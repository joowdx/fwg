import { background, handle, json, parseBody, requireUser } from '../../../../lib/api';
import { bookingPatchSchema, getBooking, getBookingEvents, updateBooking } from '../../../../lib/booking-admin';

export const GET = handle(async (ctx) => {
  requireUser(ctx, 'admin');
  const id = ctx.params.id!;
  const [booking, events] = await Promise.all([getBooking(id), getBookingEvents(id)]);
  return json({ ...booking, events });
});

export const PATCH = handle(async (ctx) => {
  const me = requireUser(ctx, 'admin');
  const patch = await parseBody(ctx, bookingPatchSchema);
  const { booking, notify } = await updateBooking(ctx.params.id!, patch, me.id);
  if (notify) await background(ctx, notify());
  return json(booking);
});
