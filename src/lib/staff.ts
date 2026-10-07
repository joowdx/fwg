// Team members (admins and staff). Invites reuse Better Auth's reset-password token, so accepting one is a password reset.
import { env } from 'cloudflare:workers';
import { and, asc, eq, like } from 'drizzle-orm';
import { z } from 'zod';
import { db, schema } from '../db';
import { HttpError } from './api';
import { sendEmail } from './email';

const { user, account, session, verification } = schema;

export const STAFF_COLORS = ['#c6f432', '#60a5fa', '#f472b6', '#fbbf24', '#34d399', '#a78bfa', '#fb923c', '#22d3ee'];

const color = z.string().regex(/^#[0-9a-f]{6}$/i);
export const staffCreateSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.email().transform((e) => e.toLowerCase()),
  phone: z.string().trim().max(40).nullish().transform((v) => v || null),
  color: color.nullish(),
  role: z.enum(['admin', 'staff']).default('staff'),
});
export const staffPatchSchema = z.object({
  name: z.string().trim().min(2).max(120),
  phone: z.string().trim().max(40).nullable().transform((v) => v || null),
  color: color.nullable(),
  role: z.enum(['admin', 'staff']),
  active: z.boolean(),
}).partial();

export async function listStaff() {
  const rows = await db.select({
    id: user.id, name: user.name, email: user.email, phone: user.phone, color: user.color,
    role: user.role, banned: user.banned, createdAt: user.createdAt,
    hasPassword: account.id,
  }).from(user).leftJoin(account, eq(account.userId, user.id)).orderBy(asc(user.name));
  return rows.map(({ banned, hasPassword, ...r }) => ({ ...r, active: !banned, hasPassword: !!hasPassword }));
}

export async function sendInvite(userId: string) {
  const u = await db.query.user.findFirst({ where: eq(user.id, userId) });
  if (!u) throw new HttpError(404, 'Team member not found');
  // A new invite replaces any earlier one, so an old link that leaked can't still set the password.
  await db.delete(verification).where(and(eq(verification.value, u.id), like(verification.identifier, 'reset-password:%')));
  const token = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(18)))).replace(/\+/g, '-').replace(/\//g, '_');
  await db.insert(verification).values({
    id: crypto.randomUUID(),
    identifier: `reset-password:${token}`,
    value: u.id,
    expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 3),
    createdAt: new Date(),
    updatedAt: new Date(),
  });
  const link = new URL(`/admin/set-password?token=${token}`, env.SITE_URL).href;
  const emailed = await sendEmail({
    to: u.email,
    subject: "You're invited to Filipino Workers",
    text: `Hi ${u.name},\n\nYou have been added to the Filipino Workers team. Set your password here (the link works for 3 days):\n${link}\n\nAfter that, sign in at ${new URL('/admin', env.SITE_URL).href} to see your jobs.`,
  });
  return { link, emailed };
}

export async function createStaff(input: z.infer<typeof staffCreateSchema>) {
  const exists = await db.query.user.findFirst({ where: eq(user.email, input.email) });
  if (exists) throw new HttpError(409, 'Someone with that email is already on the team');
  const count = (await db.select({ id: user.id }).from(user)).length;
  const [row] = await db.insert(user).values({
    id: crypto.randomUUID(),
    name: input.name,
    email: input.email,
    emailVerified: true,
    phone: input.phone,
    color: input.color ?? STAFF_COLORS[count % STAFF_COLORS.length],
    role: input.role,
    createdAt: new Date(),
    updatedAt: new Date(),
  }).returning();
  const invite = await sendInvite(row.id);
  return { ...row, inviteLink: invite.link, emailed: invite.emailed };
}

export async function updateStaff(id: string, patch: z.infer<typeof staffPatchSchema>, actorId: string) {
  if (id === actorId && (patch.active === false || patch.role === 'staff')) {
    throw new HttpError(422, "You can't deactivate or demote yourself");
  }
  const { active, ...rest } = patch;
  const prev = patch.role ? await db.query.user.findFirst({ where: eq(user.id, id), columns: { role: true } }) : undefined;
  const set = { ...rest, updatedAt: new Date(), ...(active !== undefined ? { banned: !active, banReason: active ? null : 'Deactivated' } : {}) };
  const [row] = await db.update(user).set(set).where(eq(user.id, id)).returning();
  if (!row) throw new HttpError(404, 'Team member not found');
  // Deactivation and role changes sign them out everywhere, so the next request runs with the new rights.
  if (active === false || (prev && prev.role !== patch.role)) await db.delete(session).where(eq(session.userId, id));
  return row;
}
