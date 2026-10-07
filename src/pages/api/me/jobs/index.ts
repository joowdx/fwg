import { handle, json, parseQuery, requireUser } from '../../../../lib/api';
import { listBookings, listQuerySchema } from '../../../../lib/booking-admin';

// A staff member's own assigned jobs. Admins see their own assignments here too.
export const GET = handle(async (ctx) => {
  const me = requireUser(ctx);
  const q = parseQuery(listQuerySchema, ctx.url);
  const rows = await listBookings({ ...q, status: q.status ?? 'confirmed,completed' }, me.id);
  return json(rows.map(({ adminNotes, ...r }) => r));
});
