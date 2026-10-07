import { handle, json, parseBody, requireUser } from '../../../../lib/api';
import { purgeContent } from '../../../../lib/cache';
import { createPost, listPosts, postSchema } from '../../../../lib/posts-admin';

export const GET = handle(async (ctx) => {
  requireUser(ctx, 'admin');
  return json(await listPosts());
});

export const POST = handle(async (ctx) => {
  const me = requireUser(ctx, 'admin');
  const row = await createPost(await parseBody(ctx, postSchema), me.id);
  await purgeContent(ctx);
  return json(row, { status: 201 });
});
