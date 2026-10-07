import { handle, json, parseBody, requireUser } from '../../../../lib/api';
import { purgeContent } from '../../../../lib/cache';
import { orderSchema, reorderTestimonials } from '../../../../lib/reviews-admin';

export const POST = handle(async (ctx) => {
  requireUser(ctx, 'admin');
  await reorderTestimonials((await parseBody(ctx, orderSchema)).ids);
  await purgeContent(ctx);
  return json({ ok: true });
});
