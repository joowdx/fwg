import { background, handle, json, parseBody, parseQuery, requireUser } from '../../../../lib/api';
import { bookingCreateSchema, createAdminBooking, listBookings, listQuerySchema } from '../../../../lib/booking-admin';

export const GET = handle(async (ctx) => {
  requireUser(ctx, 'admin');
  return json(await listBookings(parseQuery(listQuerySchema, ctx.url)));
});

// Bookings taken by phone or message, entered by an admin.
export const POST = handle(async (ctx) => {
  const me = requireUser(ctx, 'admin');
  const { booking, notify } = await createAdminBooking(await parseBody(ctx, bookingCreateSchema), me.id);
  if (notify) await background(ctx, notify());
  return json(booking, { status: 201 });
});
