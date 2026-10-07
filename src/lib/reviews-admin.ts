// Admin CRUD for testimonials and FAQs: short entries edited in place and ordered by hand.
import { asc, desc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db, schema } from '../db';
import { HttpError } from './api';

const { testimonials, faqs } = schema;
const LOCALE = 'en';

// No defaults on the base shapes: Zod 4 applies .default() even inside .partial(), which would wipe fields on PATCH.
const testimonialFields = z.object({
  quote: z.string().trim().min(5, 'Enter what they said').max(1500),
  name: z.string().trim().min(1, 'Enter a name').max(80),
  role: z.string().trim().max(80).nullish().transform((v) => v || null),
  rating: z.number().int().min(1).max(5).nullable(),
  featured: z.boolean(),
  published: z.boolean(),
});
export const testimonialSchema = testimonialFields.extend({
  rating: testimonialFields.shape.rating.default(5),
  featured: testimonialFields.shape.featured.default(false),
  published: testimonialFields.shape.published.default(true),
});
export const testimonialPatchSchema = testimonialFields.partial();

const faqFields = z.object({
  question: z.string().trim().min(5, 'Enter the question').max(200),
  answer: z.string().trim().min(2, 'Enter the answer').max(2000),
  published: z.boolean(),
});
export const faqSchema = faqFields.extend({ published: faqFields.shape.published.default(true) });
export const faqPatchSchema = faqFields.partial();

export const orderSchema = z.object({ ids: z.array(z.string()).min(1).max(500) });

// New entries go to the end of the list.
const nextSort = async (table: typeof testimonials | typeof faqs) => {
  const [last] = await db.select({ sort: table.sort }).from(table).where(eq(table.locale, LOCALE)).orderBy(desc(table.sort)).limit(1);
  return (last?.sort ?? 0) + 10;
};

const reorder = async (table: typeof testimonials | typeof faqs, ids: string[]) => {
  const [first, ...rest] = ids.map((id, i) => db.update(table).set({ sort: (i + 1) * 10 }).where(eq(table.id, id)));
  await db.batch([first, ...rest]);
};

const found = <T>(row: T | undefined, what: string) => {
  if (!row) throw new HttpError(404, `${what} not found`);
  return row;
};

export const listTestimonials = () =>
  db.select().from(testimonials).where(eq(testimonials.locale, LOCALE)).orderBy(asc(testimonials.sort), desc(testimonials.createdAt));

export async function createTestimonial(input: z.infer<typeof testimonialSchema>) {
  const [row] = await db.insert(testimonials).values({ ...input, locale: LOCALE, sort: await nextSort(testimonials) }).returning();
  return row;
}

export async function updateTestimonial(id: string, patch: z.infer<typeof testimonialPatchSchema>) {
  const [row] = await db.update(testimonials).set({ ...patch, updatedAt: new Date() }).where(eq(testimonials.id, id)).returning();
  return found(row, 'Review');
}

export async function deleteTestimonial(id: string) {
  found((await db.delete(testimonials).where(eq(testimonials.id, id)).returning({ id: testimonials.id }))[0], 'Review');
}

export const reorderTestimonials = (ids: string[]) => reorder(testimonials, ids);

export const listFaqs = () => db.select().from(faqs).where(eq(faqs.locale, LOCALE)).orderBy(asc(faqs.sort));

export async function createFaq(input: z.infer<typeof faqSchema>) {
  const [row] = await db.insert(faqs).values({ ...input, locale: LOCALE, sort: await nextSort(faqs) }).returning();
  return row;
}

export async function updateFaq(id: string, patch: z.infer<typeof faqPatchSchema>) {
  const [row] = await db.update(faqs).set({ ...patch, updatedAt: new Date() }).where(eq(faqs.id, id)).returning();
  return found(row, 'Question');
}

export async function deleteFaq(id: string) {
  found((await db.delete(faqs).where(eq(faqs.id, id)).returning({ id: faqs.id }))[0], 'Question');
}

export const reorderFaqs = (ids: string[]) => reorder(faqs, ids);
