// Admin CRUD for services. Bookings keep a snapshot of the service name, so deleting one never loses history.
import { and, asc, eq, ne } from 'drizzle-orm';
import { z } from 'zod';
import { db, schema } from '../db';
import { HttpError } from './api';
import { LOCAL_IMAGE, mediaIn, releaseMedia } from './media';

const { services, servicePhotos } = schema;
const LOCALE = 'en';

const optionalText = (max: number) => z.string().trim().max(max).nullish().transform((v) => v || null);

// No defaults on the base shape: Zod 4 applies .default() even inside .partial(), which would wipe fields on PATCH.
const fields = z.object({
  title: z.string().trim().min(2, 'Enter a title').max(80),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and dashes').max(80),
  summary: z.string().trim().max(300),
  body: z.string().max(20000),
  image: z.string().trim().regex(LOCAL_IMAGE, 'Upload a photo').max(500).nullish().transform((v) => v || null),
  imageAlt: optionalText(200),
  durationMin: z.number().int().min(15).max(24 * 60).nullable(),
  featured: z.boolean(),
  active: z.boolean(),
  photos: z.array(z.object({
    url: z.string().regex(LOCAL_IMAGE, 'Upload a photo').max(500),
    alt: z.string().trim().max(200).nullish().transform((v) => v || null),
  })).max(40),
});
export const serviceSchema = fields.extend({
  summary: fields.shape.summary.default(''),
  body: fields.shape.body.default(''),
  durationMin: fields.shape.durationMin.default(null),
  featured: fields.shape.featured.default(false),
  active: fields.shape.active.default(true),
  photos: fields.shape.photos.default([]),
});
export const servicePatchSchema = fields.partial();
export const orderSchema = z.object({ ids: z.array(z.string()).min(1).max(200) });

export const listServices = () =>
  db.select().from(services).where(eq(services.locale, LOCALE)).orderBy(asc(services.sort), asc(services.title));

export async function getServiceById(id: string) {
  const row = await db.query.services.findFirst({ where: eq(services.id, id) });
  if (!row) throw new HttpError(404, 'Service not found');
  const photos = await db.select({ url: servicePhotos.url, alt: servicePhotos.alt }).from(servicePhotos)
    .where(eq(servicePhotos.serviceId, id)).orderBy(asc(servicePhotos.sort));
  return { ...row, photos };
}

type Photo = { url: string; alt: string | null };
const photoRows = (serviceId: string, photos: Photo[]) => photos.map((p, i) => ({ serviceId, url: p.url, alt: p.alt, sort: i }));

async function assertSlugFree(slug: string, exceptId?: string) {
  const clash = await db.query.services.findFirst({
    where: and(eq(services.locale, LOCALE), eq(services.slug, slug), ...(exceptId ? [ne(services.id, exceptId)] : [])),
  });
  if (clash) throw new HttpError(422, 'Validation failed', { slug: ['Another service already uses this address'] });
}

export async function createService({ photos, ...input }: z.infer<typeof serviceSchema>) {
  await assertSlugFree(input.slug);
  const last = await db.select({ sort: services.sort }).from(services).orderBy(asc(services.sort));
  const sort = (last.at(-1)?.sort ?? 0) + 10;
  const [row] = await db.insert(services).values({ ...input, locale: LOCALE, sort }).returning();
  if (photos.length) await db.insert(servicePhotos).values(photoRows(row.id, photos));
  return getServiceById(row.id);
}

export async function updateService(id: string, { photos, ...patch }: z.infer<typeof servicePatchSchema>) {
  const before = await getServiceById(id);
  if (patch.slug) await assertSlugFree(patch.slug, id);
  // One batch so the gallery is replaced atomically with the rest of the edit.
  await db.batch([
    db.update(services).set({ ...patch, updatedAt: new Date() }).where(eq(services.id, id)),
    ...(photos ? [db.delete(servicePhotos).where(eq(servicePhotos.serviceId, id))] : []),
    ...(photos?.length ? [db.insert(servicePhotos).values(photoRows(id, photos))] : []),
  ]);
  // Photos taken out of this service are deleted from storage unless something else still uses them.
  const dropped = [
    ...(patch.image !== undefined && patch.image !== before.image ? [before.image] : []),
    ...(photos ? before.photos.filter((p) => !photos.some((n) => n.url === p.url)).map((p) => p.url) : []),
    ...(patch.body !== undefined ? mediaIn(before.body).filter((u) => !patch.body!.includes(u)) : []),
  ];
  await releaseMedia(dropped);
  return getServiceById(id);
}

export async function deleteService(id: string) {
  const before = await getServiceById(id);
  await db.delete(services).where(eq(services.id, id)); // photos cascade
  await releaseMedia([before.image, ...before.photos.map((p) => p.url), ...mediaIn(before.body)]);
}

export async function reorderServices(ids: string[]) {
  const [first, ...rest] = ids.map((id, i) => db.update(services).set({ sort: (i + 1) * 10 }).where(eq(services.id, id)));
  await db.batch([first, ...rest]);
}
