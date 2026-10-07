import { handle, json, requireUser } from '../../../../../lib/api';
import { markCompleted } from '../../../../../lib/booking-admin';

export const POST = handle(async (ctx) => {
  const me = requireUser(ctx);
  const { adminNotes, ...job } = await markCompleted(ctx.params.id!, me.id);
  return json(job);
});
