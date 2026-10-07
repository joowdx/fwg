import { handle, requireUser } from '../../../lib/api';
import { purgeContent } from '../../../lib/cache';

// Drops every cached public page. Run after a deploy so visitors get pages rendered by the new code.
export const POST = handle(async (ctx) => {
  requireUser(ctx, 'admin');
  await purgeContent(ctx);
  return new Response(null, { status: 204 });
});
