// Edge caching for public pages. Every public page carries the CONTENT tag; any admin write purges it.
// Content changes rarely and pages are cheap to rebuild, so one tag beats per-entity bookkeeping.
import type { APIContext, AstroGlobal } from 'astro';

export const CONTENT_TAG = 'content';

export function cachePublic(ctx: AstroGlobal | APIContext) {
  ctx.cache?.set({ maxAge: 60 * 60 * 24, swr: 60, tags: [CONTENT_TAG] });
}

export async function purgeContent(ctx: APIContext) {
  try {
    await ctx.cache?.invalidate({ tags: [CONTENT_TAG] });
  } catch (err) {
    // Cache purging is unavailable in local dev; a stale page is not worth failing the save over.
    console.warn(JSON.stringify({ msg: 'cache purge failed', error: String(err) }));
  }
}
