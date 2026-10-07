import { handle, json, parseBody, requireUser } from '../../../../lib/api';
import { purgeContent } from '../../../../lib/cache';
import { deletePost, getPostById, postPatchSchema, updatePost } from '../../../../lib/posts-admin';

export const GET = handle(async (ctx) => {
  requireUser(ctx, 'admin');
  return json(await getPostById(ctx.params.id!));
});

export const PATCH = handle(async (ctx) => {
  requireUser(ctx, 'admin');
  const row = await updatePost(ctx.params.id!, await parseBody(ctx, postPatchSchema));
  await purgeContent(ctx);
  return json(row);
});

export const DELETE = handle(async (ctx) => {
  requireUser(ctx, 'admin');
  await deletePost(ctx.params.id!);
  await purgeContent(ctx);
  return new Response(null, { status: 204 });
});
