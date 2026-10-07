import { handle, json, parseBody, requireUser } from '../../../../lib/api';
import { purgeContent } from '../../../../lib/cache';
import { deleteFaq, faqPatchSchema, updateFaq } from '../../../../lib/reviews-admin';

export const PATCH = handle(async (ctx) => {
  requireUser(ctx, 'admin');
  const row = await updateFaq(ctx.params.id!, await parseBody(ctx, faqPatchSchema));
  await purgeContent(ctx);
  return json(row);
});

export const DELETE = handle(async (ctx) => {
  requireUser(ctx, 'admin');
  await deleteFaq(ctx.params.id!);
  await purgeContent(ctx);
  return new Response(null, { status: 204 });
});
