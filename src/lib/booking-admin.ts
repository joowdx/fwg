// Admin and staff operations on bookings. Endpoints authorize; this module applies the rules and writes the audit log.
import { and, desc, eq, gte, inArray, isNull, like, lt, or, sql, type SQL } from 'drizzle-orm';
import { z } from 'zod';
import { db, schema } from '../db';
import { BOOKING_STATUSES, TIME_WINDOWS } from '../db/schema';
import { HttpError } from './api';
import { notifyConfirmed, type Booking } from './bookings';

const { bookings, bookingStaff, bookingEvents, user } = schema;

export type BookingRow = Booking & { staffIds: string[] };

export const listQuerySchema = z.object({
  status: z.string().optional(), // comma-separated
  from: z.iso.datetime({ offset: true }).optional(),
  to: z.iso.datetime({ offset: true }).optional(),
  staff: z.string().optional(),
  q: z.string().trim().max(100).optional(),
  limit: z.coerce.number().int().min(1).max(500).default(200),
});

// A booking falls in [from, to) if its scheduled slot overlaps it, or, while unscheduled, its preferred date does.
function rangeFilter(from?: string, to?: string): SQL | undefined {
  if (!from && !to) return undefined;
  const f = from ? new Date(from) : undefined;
  const t = to ? new Date(to) : undefined;
  const ymd = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: 'Europe/Athens' });
  return or(
    and(...[t && lt(bookings.scheduledStart, t), f && sql`coalesce(${bookings.scheduledEnd}, ${bookings.scheduledStart}) > ${f.getTime()}`].filter(Boolean) as SQL[]),
    and(isNull(bookings.scheduledStart), ...[f && gte(bookings.preferredDate, ymd(f)), t && lt(bookings.preferredDate, ymd(t))].filter(Boolean) as SQL[]),
  );
}

async function attachStaff(rows: Booking[]): Promise<BookingRow[]> {
  if (!rows.length) return [];
  const links = await db.select().from(bookingStaff).where(inArray(bookingStaff.bookingId, rows.map((r) => r.id)));
  return rows.map((r) => ({ ...r, staffIds: links.filter((l) => l.bookingId === r.id).map((l) => l.userId) }));
}

// onlyUserId restricts the list to jobs assigned to that staff member.
export async function listBookings(q: z.infer<typeof listQuerySchema>, onlyUserId?: string) {
  const where: (SQL | undefined)[] = [rangeFilter(q.from, q.to)];
  const statuses = q.status?.split(',').filter((s): s is Booking['status'] => (BOOKING_STATUSES as readonly string[]).includes(s));
  if (statuses?.length) where.push(inArray(bookings.status, statuses));
  const staffId = onlyUserId ?? q.staff;
  if (staffId === 'none') where.push(sql`not exists (select 1 from ${bookingStaff} where ${bookingStaff.bookingId} = ${bookings.id})`);
  else if (staffId) where.push(sql`exists (select 1 from ${bookingStaff} where ${bookingStaff.bookingId} = ${bookings.id} and ${bookingStaff.userId} = ${staffId})`);
  if (q.q) {
    const term = `%${q.q}%`;
    where.push(or(like(bookings.ref, term), like(bookings.customerName, term), like(bookings.customerPhone, term), like(bookings.customerEmail, term), like(bookings.address, term)));
  }
  const rows = await db.select().from(bookings)
    .where(and(...where))
    .orderBy(sql`coalesce(${bookings.scheduledStart}, unixepoch(${bookings.preferredDate}) * 1000)`, desc(bookings.createdAt))
    .limit(q.limit);
  return attachStaff(rows);
}

export async function getBooking(id: string, onlyUserId?: string) {
  const row = await db.query.bookings.findFirst({ where: eq(bookings.id, id) });
  if (!row) throw new HttpError(404, 'Booking not found');
  const [withStaff] = await attachStaff([row]);
  if (onlyUserId && !withStaff.staffIds.includes(onlyUserId)) throw new HttpError(404, 'Booking not found');
  return withStaff;
}

export async function getBookingEvents(id: string) {
  return db.select({
    id: bookingEvents.id, type: bookingEvents.type, data: bookingEvents.data, createdAt: bookingEvents.createdAt,
    actorName: user.name,
  }).from(bookingEvents).leftJoin(user, eq(user.id, bookingEvents.actorId))
    .where(eq(bookingEvents.bookingId, id)).orderBy(desc(bookingEvents.createdAt));
}

const nullableText = (max: number) => z.string().trim().max(max).nullish().transform((v) => v || null);
const instant = z.iso.datetime({ offset: true }).nullable().transform((v) => (v ? new Date(v) : null));

export const bookingPatchSchema = z.object({
  status: z.enum(BOOKING_STATUSES),
  serviceId: z.uuid().nullable(),
  preferredDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  timeWindow: z.enum(TIME_WINDOWS),
  customerName: z.string().trim().min(2).max(120),
  customerPhone: z.string().trim().min(6).max(40),
  customerEmail: z.union([z.literal(''), z.email()]).nullish().transform((v) => v || null),
  address: z.string().trim().min(4).max(300),
  area: nullableText(120),
  notes: nullableText(2000),
  adminNotes: nullableText(4000),
  scheduledStart: instant,
  scheduledEnd: instant,
  staffIds: z.array(z.string()).max(20),
}).partial();

export const bookingCreateSchema = bookingPatchSchema.required({
  preferredDate: true, timeWindow: true, customerName: true, customerPhone: true, address: true,
}).extend({ source: z.enum(['phone', 'whatsapp', 'viber', 'email', 'walk-in', 'other']).default('phone') });

const EDITABLE = ['serviceId', 'preferredDate', 'timeWindow', 'customerName', 'customerPhone', 'customerEmail', 'address', 'area', 'notes', 'adminNotes'] as const;

export async function updateBooking(id: string, patch: z.infer<typeof bookingPatchSchema>, actorId: string) {
  const before = await getBooking(id);
  const start = patch.scheduledStart !== undefined ? patch.scheduledStart : before.scheduledStart;
  const end = patch.scheduledEnd !== undefined ? patch.scheduledEnd : before.scheduledEnd;
  const status = patch.status ?? before.status;

  if ((start === null) !== (end === null)) throw new HttpError(422, 'Set both a start and an end time');
  if (start && end && end <= start) throw new HttpError(422, 'The end time must be after the start time');
  if (status === 'confirmed' && !start) throw new HttpError(422, 'Schedule a time before confirming');

  const set: Partial<Booking> = { updatedAt: new Date() };
  const changed: string[] = [];
  for (const key of EDITABLE) {
    if (patch[key] !== undefined && patch[key] !== before[key]) {
      (set as Record<string, unknown>)[key] = patch[key];
      changed.push(key);
    }
  }
  if (patch.serviceId !== undefined && patch.serviceId !== before.serviceId) {
    const svc = patch.serviceId ? await db.query.services.findFirst({ where: eq(schema.services.id, patch.serviceId) }) : null;
    if (patch.serviceId && !svc) throw new HttpError(422, 'Unknown service');
    set.serviceName = svc?.title ?? null;
  }
  const rescheduled = start?.getTime() !== before.scheduledStart?.getTime() || end?.getTime() !== before.scheduledEnd?.getTime();
  if (rescheduled) Object.assign(set, { scheduledStart: start, scheduledEnd: end });
  if (status !== before.status) set.status = status;

  let added: string[] = [];
  let removed: string[] = [];
  if (patch.staffIds) {
    const next = [...new Set(patch.staffIds)];
    if (next.length) {
      const found = await db.select({ id: user.id }).from(user).where(inArray(user.id, next));
      if (found.length !== next.length) throw new HttpError(422, 'Unknown staff member');
    }
    added = next.filter((s) => !before.staffIds.includes(s));
    removed = before.staffIds.filter((s) => !next.includes(s));
  }

  // One batch so the booking, its staff links and the audit trail change together.
  const writes = [
    db.update(bookings).set(set).where(eq(bookings.id, id)),
    ...(removed.length ? [db.delete(bookingStaff).where(and(eq(bookingStaff.bookingId, id), inArray(bookingStaff.userId, removed)))] : []),
    ...(added.length ? [db.insert(bookingStaff).values(added.map((userId) => ({ bookingId: id, userId })))] : []),
    ...(status !== before.status ? [db.insert(bookingEvents).values({ bookingId: id, actorId, type: 'status', data: { from: before.status, to: status } })] : []),
    ...(rescheduled ? [db.insert(bookingEvents).values({ bookingId: id, actorId, type: 'scheduled', data: { start: start?.toISOString() ?? null, end: end?.toISOString() ?? null } })] : []),
    ...(added.length || removed.length ? [db.insert(bookingEvents).values({ bookingId: id, actorId, type: 'assigned', data: { added, removed } })] : []),
    ...(changed.length ? [db.insert(bookingEvents).values({ bookingId: id, actorId, type: 'edited', data: { fields: changed } })] : []),
  ] as const;
  await db.batch(writes as unknown as [typeof writes[0], ...typeof writes[number][]]);

  const after = await getBooking(id);
  // Email the customer when a booking becomes confirmed, or a confirmed booking moves.
  const notify = after.status === 'confirmed' && (before.status !== 'confirmed' || rescheduled);
  return { booking: after, notify: notify ? () => notifyConfirmed(after) : null };
}

export async function markCompleted(id: string, actorId: string) {
  const b = await getBooking(id, actorId);
  if (b.status !== 'confirmed') throw new HttpError(409, 'Only confirmed jobs can be completed');
  await db.batch([
    db.update(bookings).set({ status: 'completed', updatedAt: new Date() }).where(eq(bookings.id, id)),
    db.insert(bookingEvents).values({ bookingId: id, actorId, type: 'status', data: { from: b.status, to: 'completed' } }),
  ]);
  return getBooking(id);
}

