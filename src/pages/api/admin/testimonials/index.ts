import { handle, json, parseBody, requireUser } from '../../../../lib/api';
import { purgeContent } from '../../../../lib/cache';
import { createTestimonial, listTestimonials, testimonialSchema } from '../../../../lib/reviews-admin';

export const GET = handle(async (ctx) => {
  requireUser(ctx, 'admin');
  return json(await listTestimonials());
});

export const POST = handle(async (ctx) => {
  requireUser(ctx, 'admin');
  const row = await createTestimonial(await parseBody(ctx, testimonialSchema));
  await purgeContent(ctx);
  return json(row, { status: 201 });
});
