import { handle, json, parseBody, requireUser } from '../../../../lib/api';
import { purgeContent } from '../../../../lib/cache';
import { orderSchema, reorderServices } from '../../../../lib/services-admin';

export const POST = handle(async (ctx) => {
  requireUser(ctx, 'admin');
  await reorderServices((await parseBody(ctx, orderSchema)).ids);
  await purgeContent(ctx);
  return json({ ok: true });
});
