// Admin CRUD for services. Bookings keep a snapshot of the service name, so deleting one never loses history.
import { and, asc, eq, ne } from 'drizzle-orm';
import { z } from 'zod';
import { db, schema } from '../db';
import { HttpError } from './api';

const { services } = schema;
const LOCALE = 'en';

const optionalText = (max: number) => z.string().trim().max(max).nullish().transform((v) => v || null);

// No defaults on the base shape: Zod 4 applies .default() even inside .partial(), which would wipe fields on PATCH.
const fields = z.object({
  title: z.string().trim().min(2, 'Enter a title').max(80),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and dashes').max(80),
  summary: z.string().trim().max(300),
  body: z.string().max(20000),
  image: optionalText(500),
  imageAlt: optionalText(200),
  durationMin: z.number().int().min(15).max(24 * 60).nullable(),
  featured: z.boolean(),
  active: z.boolean(),
});
export const serviceSchema = fields.extend({
  summary: fields.shape.summary.default(''),
  body: fields.shape.body.default(''),
  durationMin: fields.shape.durationMin.default(null),
  featured: fields.shape.featured.default(false),
  active: fields.shape.active.default(true),
});
export const servicePatchSchema = fields.partial();
export const orderSchema = z.object({ ids: z.array(z.string()).min(1).max(200) });

export const listServices = () =>
  db.select().from(services).where(eq(services.locale, LOCALE)).orderBy(asc(services.sort), asc(services.title));

export async function getServiceById(id: string) {
  const row = await db.query.services.findFirst({ where: eq(services.id, id) });
  if (!row) throw new HttpError(404, 'Service not found');
  return row;
}

async function assertSlugFree(slug: string, exceptId?: string) {
  const clash = await db.query.services.findFirst({
    where: and(eq(services.locale, LOCALE), eq(services.slug, slug), ...(exceptId ? [ne(services.id, exceptId)] : [])),
  });
  if (clash) throw new HttpError(422, 'Validation failed', { slug: ['Another service already uses this address'] });
}

export async function createService(input: z.infer<typeof serviceSchema>) {
  await assertSlugFree(input.slug);
  const last = await db.select({ sort: services.sort }).from(services).orderBy(asc(services.sort));
  const sort = (last.at(-1)?.sort ?? 0) + 10;
  const [row] = await db.insert(services).values({ ...input, locale: LOCALE, sort }).returning();
  return row;
}

export async function updateService(id: string, patch: z.infer<typeof servicePatchSchema>) {
  await getServiceById(id);
  if (patch.slug) await assertSlugFree(patch.slug, id);
  const [row] = await db.update(services).set({ ...patch, updatedAt: new Date() }).where(eq(services.id, id)).returning();
  return row;
}

export async function deleteService(id: string) {
  await getServiceById(id);
  await db.delete(services).where(eq(services.id, id));
}

export async function reorderServices(ids: string[]) {
  const [first, ...rest] = ids.map((id, i) => db.update(services).set({ sort: (i + 1) * 10 }).where(eq(services.id, id)));
  await db.batch([first, ...rest]);
}
