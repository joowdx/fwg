import { handle, json, requireUser } from '../../../../../lib/api';
import { getBooking } from '../../../../../lib/booking-admin';

export const GET = handle(async (ctx) => {
  const me = requireUser(ctx);
  const { adminNotes, ...job } = await getBooking(ctx.params.id!, me.id);
  return json(job);
});
