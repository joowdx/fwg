import { handle, json, parseBody, requireUser } from '../../../../lib/api';
import { purgeContent } from '../../../../lib/cache';
import { deleteTestimonial, testimonialPatchSchema, updateTestimonial } from '../../../../lib/reviews-admin';

export const PATCH = handle(async (ctx) => {
  requireUser(ctx, 'admin');
  const row = await updateTestimonial(ctx.params.id!, await parseBody(ctx, testimonialPatchSchema));
  await purgeContent(ctx);
  return json(row);
});

export const DELETE = handle(async (ctx) => {
  requireUser(ctx, 'admin');
  await deleteTestimonial(ctx.params.id!);
  await purgeContent(ctx);
  return new Response(null, { status: 204 });
});
