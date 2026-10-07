// Booking rules shared by the public form endpoint and the admin API.
import { env } from 'cloudflare:workers';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { db, schema } from '../db';
import { HttpError } from './api';
import { TIME_WINDOWS } from '../db/schema';
import { sendEmail } from './email';
import { TIME_ZONE } from './format';
import { getSettings } from './content';

export type Booking = typeof schema.bookings.$inferSelect;

export const TIME_WINDOW_LABELS: Record<(typeof TIME_WINDOWS)[number], string> = {
  morning: 'Morning (8:00–12:00)',
  afternoon: 'Afternoon (12:00–17:00)',
  evening: 'Evening (17:00–20:00)',
  flexible: 'Any time',
};

// Today's date in Athens as YYYY-MM-DD.
export const athensToday = () => new Date().toLocaleDateString('en-CA', { timeZone: TIME_ZONE });

const addDays = (ymd: string, days: number) => {
  const d = new Date(`${ymd}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

const trimmed = (max: number) => z.string().trim().max(max);

// A real calendar date as YYYY-MM-DD: the regex alone lets through 2026-02-30 and 2026-12-45.
export const ymdSchema = (message = 'Pick a date') => z.string().regex(/^\d{4}-\d{2}-\d{2}$/, message).refine((v) => {
  const [y, m, d] = v.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toISOString().slice(0, 10) === v;
}, message);

// List order for a booking (bookings.sort_at): its scheduled start, else midnight UTC of the preferred date.
export const sortAt = (b: { scheduledStart: Date | null; preferredDate: string }) =>
  b.scheduledStart?.getTime() ?? Date.parse(`${b.preferredDate}T00:00:00Z`);

export const publicBookingSchema = z.object({
  serviceId: z.uuid().nullish(),
  preferredDate: ymdSchema(),
  timeWindow: z.enum(TIME_WINDOWS),
  customerName: trimmed(120).min(2, 'Enter your name'),
  customerPhone: trimmed(40).regex(/^[+\d][\d\s().-]{6,}$/, 'Enter a valid phone number'),
  customerEmail: z.union([z.literal(''), z.email('Enter a valid email')]).nullish(),
  address: trimmed(300).min(4, 'Enter the address'),
  area: trimmed(120).nullish(),
  notes: trimmed(2000).nullish(),
  turnstileToken: z.string(),
  website: z.string().optional(), // honeypot: real people leave it empty
}).superRefine((v, ctx) => {
  const today = athensToday();
  if (v.preferredDate < today) ctx.addIssue({ code: 'custom', path: ['preferredDate'], message: 'Pick a date from today on' });
  if (v.preferredDate > addDays(today, 180)) ctx.addIssue({ code: 'custom', path: ['preferredDate'], message: 'Pick a date within the next 6 months' });
});

// Unambiguous characters only, so the code can be read out over the phone.
const REF_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export function newRef() {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return 'FW-' + Array.from(bytes, (b) => REF_ALPHABET[b % REF_ALPHABET.length]).join('');
}

type NewBooking = Omit<z.infer<typeof publicBookingSchema>, 'turnstileToken' | 'website'>;

// Inserts the booking and its 'created' event in one batch. `extra` lets the admin API set the schedule, staff and
// notes in the same write; the caller has already validated them.
export async function createBooking(
  input: NewBooking,
  opts: { source: string; actorId: string | null; extra?: Partial<Pick<Booking, 'status' | 'scheduledStart' | 'scheduledEnd' | 'adminNotes'>>; staffIds?: string[] },
) {
  const service = input.serviceId
    ? await db.query.services.findFirst({ where: eq(schema.services.id, input.serviceId) })
    : undefined;
  // Admins may book a hidden service; the website form only offers active ones.
  if (input.serviceId && (!service || (!service.active && opts.source === 'website'))) {
    throw new HttpError(422, 'Validation failed', { serviceId: ['Pick one of the listed services'] });
  }

  const id = crypto.randomUUID();
  const scheduledStart = opts.extra?.scheduledStart ?? null;
  const staffIds = [...new Set(opts.staffIds ?? [])];
  const [[booking]] = await db.batch([
    db.insert(schema.bookings).values({
      id,
      ref: newRef(),
      serviceId: service?.id ?? null,
      serviceName: service?.title ?? null,
      customerName: input.customerName,
      customerPhone: input.customerPhone,
      customerEmail: input.customerEmail || null,
      address: input.address,
      area: input.area || null,
      notes: input.notes || null,
      preferredDate: input.preferredDate,
      timeWindow: input.timeWindow,
      source: opts.source,
      ...opts.extra,
      sortAt: sortAt({ scheduledStart, preferredDate: input.preferredDate }),
    }).returning(),
    db.insert(schema.bookingEvents).values({ bookingId: id, type: 'created', actorId: opts.actorId, data: { source: opts.source } }),
    ...(staffIds.length ? [db.insert(schema.bookingStaff).values(staffIds.map((userId) => ({ bookingId: id, userId })))] : []),
  ]);
  return booking;
}

const adminUrl = (b: Booking) => new URL(`/admin/bookings/${b.id}`, env.SITE_URL).href;

const summary = (b: Booking) => [
  `Reference: ${b.ref}`,
  `Service: ${b.serviceName ?? 'Not specified'}`,
  `Preferred date: ${b.preferredDate}, ${TIME_WINDOW_LABELS[b.timeWindow]}`,
  `Address: ${b.address}${b.area ? `, ${b.area}` : ''}`,
].join('\n');

export async function notifyNewBooking(b: Booking) {
  const s = await getSettings();
  const lines = [
    `New booking request from ${b.customerName}.`, '',
    summary(b),
    `Phone: ${b.customerPhone}`,
    ...(b.customerEmail ? [`Email: ${b.customerEmail}`] : []),
    ...(b.notes ? ['', 'Notes:', b.notes] : []),
    '', `Open it: ${adminUrl(b)}`,
  ];
  const tasks = [sendEmail({
    to: s.contact.email,
    subject: `New booking ${b.ref}: ${b.serviceName ?? 'cleaning'} on ${b.preferredDate}`,
    text: lines.join('\n'),
    replyTo: b.customerEmail ?? undefined,
  })];
  if (b.customerEmail) {
    tasks.push(sendEmail({
      to: b.customerEmail,
      subject: `We got your booking request (${b.ref})`,
      text: [
        `Hi ${b.customerName},`, '',
        'Thanks for booking with Filipino Workers. We will contact you shortly to confirm the exact time.', '',
        summary(b), '',
        `Questions? Call or WhatsApp us on ${s.contact.phoneDisplay}.`,
      ].join('\n'),
      replyTo: s.contact.email,
    }));
  }
  await Promise.all(tasks);
}

export async function notifyConfirmed(b: Booking) {
  if (!b.customerEmail || !b.scheduledStart) return;
  const s = await getSettings();
  const when = b.scheduledStart.toLocaleString('en-GB', {
    weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: TIME_ZONE,
  });
  await sendEmail({
    to: b.customerEmail,
    subject: `Your cleaning is confirmed for ${when} (${b.ref})`,
    text: [
      `Hi ${b.customerName},`, '',
      `Your booking is confirmed for ${when}.`, '',
      summary(b), '',
      `Need to change something? Call or WhatsApp us on ${s.contact.phoneDisplay}.`,
    ].join('\n'),
    replyTo: s.contact.email,
  });
}
