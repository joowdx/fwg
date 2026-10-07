import type { APIRoute } from 'astro';
import { getPosts, getServices } from '../lib/content';
import { cachePublic } from '../lib/cache';

export const GET: APIRoute = async (ctx) => {
  const [services, posts] = await Promise.all([getServices(), getPosts()]);
  cachePublic(ctx);
  const paths = ['/', '/services', '/about', '/testimonials', '/blog', ...services.map((s) => `/services/${s.slug}`), ...posts.map((p) => `/blog/${p.slug}`)];
  const urls = paths.map((p) => `<url><loc>${new URL(p, ctx.site).href}</loc></url>`).join('');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
