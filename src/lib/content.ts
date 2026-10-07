// Read-side queries for the public site.
import { and, asc, desc, eq, sql } from 'drizzle-orm';
import { db, schema } from '../db';
import type { Settings } from './settings';

const { services, servicePhotos, testimonials, faqs, posts, settings, media } = schema;
const LOCALE = 'en';

export async function getSettings(): Promise<Settings> {
  const rows = await db.select().from(settings).where(eq(settings.locale, LOCALE));
  return Object.fromEntries(rows.map((r) => [r.key, r.value])) as Settings;
}

export const getServices = () =>
  db.select().from(services)
    .where(and(eq(services.locale, LOCALE), eq(services.active, true)))
    .orderBy(asc(services.sort), asc(services.title));

// A service and its showcase photos in one round trip. Photo sizes come from the media registry
// (null for static files and older uploads).
export async function getServiceWithPhotos(slug: string) {
  const match = and(eq(services.locale, LOCALE), eq(services.slug, slug), eq(services.active, true));
  const [svc, photos] = await db.batch([
    db.select().from(services).where(match).limit(1),
    db.select({ url: servicePhotos.url, alt: servicePhotos.alt, width: media.width, height: media.height })
      .from(servicePhotos)
      .innerJoin(services, eq(services.id, servicePhotos.serviceId))
      .leftJoin(media, eq(media.key, sql`substr(${servicePhotos.url}, ${'/media/'.length + 1})`))
      .where(match)
      .orderBy(asc(servicePhotos.sort)),
  ]);
  return svc[0] ? { svc: svc[0], photos } : null;
}

export const getTestimonials = (opts: { featured?: boolean } = {}) =>
  db.select().from(testimonials)
    .where(and(
      eq(testimonials.locale, LOCALE),
      eq(testimonials.published, true),
      opts.featured ? eq(testimonials.featured, true) : undefined,
    ))
    .orderBy(asc(testimonials.sort), desc(testimonials.createdAt));

export const getFaqs = () =>
  db.select().from(faqs)
    .where(and(eq(faqs.locale, LOCALE), eq(faqs.published, true)))
    .orderBy(asc(faqs.sort));

const published = and(eq(posts.locale, LOCALE), eq(posts.status, 'published'));

export const getPosts = (limit?: number) => {
  const q = db.select({
    slug: posts.slug, title: posts.title, excerpt: posts.excerpt, cover: posts.cover, coverAlt: posts.coverAlt, publishedAt: posts.publishedAt,
  }).from(posts).where(published).orderBy(desc(posts.publishedAt));
  return limit ? q.limit(limit) : q;
};

export const getPost = (slug: string) =>
  db.query.posts.findFirst({ where: and(published, eq(posts.slug, slug)) });

export type Service = typeof services.$inferSelect;
export type Testimonial = typeof testimonials.$inferSelect;
export type Faq = typeof faqs.$inferSelect;
