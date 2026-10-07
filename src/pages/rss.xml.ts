import type { APIRoute } from 'astro';
import { getPosts, getSettings } from '../lib/content';
import { cachePublic } from '../lib/cache';
import { en as t } from '../content/en';

const esc = (s: string) => s.replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[c]!);

export const GET: APIRoute = async (ctx) => {
  const [s, posts] = await Promise.all([getSettings(), getPosts(50)]);
  cachePublic(ctx);
  const site = ctx.site!;
  const items = posts.map((p) => {
    const link = new URL(`/blog/${p.slug}`, site).href;
    return `<item><title>${esc(p.title)}</title><link>${link}</link><guid>${link}</guid>${p.publishedAt ? `<pubDate>${p.publishedAt.toUTCString()}</pubDate>` : ''}<description>${esc(p.excerpt)}</description></item>`;
  }).join('');
  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${esc(`${s.contact.name} · ${t.blog.title}`)}</title><link>${new URL('/blog', site).href}</link><description>${esc(t.blog.sub)}</description>${items}</channel></rss>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
};
