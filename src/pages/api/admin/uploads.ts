import { background, handle, HttpError, json, parseBody, requireUser } from '../../../lib/api';
import { z } from 'zod';
import { MEDIA_PREFIX, releaseMedia, sweepOrphans, uploadImage } from '../../../lib/media';

export const POST = handle(async (ctx) => {
  const me = requireUser(ctx, 'admin');
  const form = await ctx.request.formData().catch(() => null);
  const file = form?.get('file');
  if (!(file instanceof File)) throw new HttpError(400, 'Attach a photo');
  const result = await uploadImage(file, me.id);
  // Piggyback the orphan sweep on uploads; it only touches files older than a day.
  await background(ctx, sweepOrphans());
  return json(result, { status: 201 });
});

// Drop an upload the editor discarded before saving. Only deletes it if no content uses it.
export const DELETE = handle(async (ctx) => {
  requireUser(ctx, 'admin');
  const { url } = await parseBody(ctx, z.object({ url: z.string().startsWith(MEDIA_PREFIX) }));
  await releaseMedia([url]);
  return new Response(null, { status: 204 });
});
