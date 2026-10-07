import { background, handle, json, parseBody, requireUser } from '../../../../lib/api';
import { bookingCreateSchema, getBooking, listBookings, listQuerySchema, updateBooking } from '../../../../lib/booking-admin';
import { createBooking } from '../../../../lib/bookings';

export const GET = handle(async (ctx) => {
  requireUser(ctx, 'admin');
  const q = listQuerySchema.parse(Object.fromEntries(ctx.url.searchParams));
  return json(await listBookings(q));
});

// Bookings taken by phone or message, entered by an admin.
export const POST = handle(async (ctx) => {
  const me = requireUser(ctx, 'admin');
  const { source, status, scheduledStart, scheduledEnd, staffIds, adminNotes, ...input } = await parseBody(ctx, bookingCreateSchema);
  const created = await createBooking(input, { source, actorId: me.id });
  const extra = { status, scheduledStart, scheduledEnd, staffIds, adminNotes };
  if (Object.values(extra).some((v) => v !== undefined)) {
    const { booking, notify } = await updateBooking(created.id, extra, me.id);
    if (notify) await background(ctx, notify());
    return json(booking, { status: 201 });
  }
  return json(await getBooking(created.id), { status: 201 });
});
