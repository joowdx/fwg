import { handle, json, parseBody, requireUser } from '../../../../lib/api';
import { purgeContent } from '../../../../lib/cache';
import { createFaq, listFaqs, faqSchema } from '../../../../lib/reviews-admin';

export const GET = handle(async (ctx) => {
  requireUser(ctx, 'admin');
  return json(await listFaqs());
});

export const POST = handle(async (ctx) => {
  requireUser(ctx, 'admin');
  const row = await createFaq(await parseBody(ctx, faqSchema));
  await purgeContent(ctx);
  return json(row, { status: 201 });
});
