// Serves uploaded photos from R2. Keys are random and never reused, so responses cache forever.
// Honours If-None-Match (304) and single byte ranges (206), which R2 resolves from the request headers.
import { env } from 'cloudflare:workers';
import type { APIRoute } from 'astro';

export const GET: APIRoute = async ({ params, request }) => {
  const key = params.key;
  if (!key) return new Response('Not found', { status: 404 });
  const wantsRange = request.headers.has('Range');
  let obj: R2Object | R2ObjectBody | null;
  try {
    obj = await env.MEDIA.get(key, { onlyIf: request.headers, range: wantsRange ? request.headers : undefined });
  } catch {
    // R2 rejects ranges it cannot satisfy, e.g. past the end of the object.
    const head = await env.MEDIA.head(key);
    if (!head) return new Response('Not found', { status: 404 });
    return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${head.size}` } });
  }
  // Let the edge remember misses too, so bots probing random keys don't read R2 on every request.
  if (!obj) return new Response('Not found', { status: 404, headers: { 'Cloudflare-CDN-Cache-Control': 'public, max-age=3600' } });

  const headers = new Headers();
  obj.writeHttpMetadata(headers);
  headers.set('ETag', obj.httpEtag);
  headers.set('Accept-Ranges', 'bytes');
  // The adapter defaults the CDN to no-store; photos are immutable, so let the edge keep them.
  headers.set('Cloudflare-CDN-Cache-Control', 'public, max-age=2592000');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Content-Security-Policy', "default-src 'none'");
  // A precondition match (If-None-Match) returns metadata without a body.
  if (!('body' in obj)) return new Response(null, { status: 304, headers });

  const range = wantsRange ? obj.range : undefined;
  if (range) {
    const size = obj.size;
    // A start past the end cannot be satisfied; R2 may hand back the whole object instead.
    const start = /^bytes=(\d+)-/.exec(request.headers.get('Range')!)?.[1];
    if (start !== undefined && Number(start) >= size) {
      return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
    }
    // R2 usually resolves the range to offset/length, but a suffix range may come back as given.
    const { offset: from, length: len, suffix } = range as { offset?: number; length?: number; suffix?: number };
    const offset = suffix !== undefined ? Math.max(0, size - suffix) : (from ?? 0);
    const length = Math.min(len ?? size, size - offset);
    headers.set('Content-Range', `bytes ${offset}-${offset + length - 1}/${size}`);
    headers.set('Content-Length', String(length));
    return new Response(obj.body, { status: 206, headers });
  }
  return new Response(obj.body, { headers });
};
