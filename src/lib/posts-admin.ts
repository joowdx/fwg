// Admin CRUD for blog posts. Photos dropped from a post (cover or inline) are released from storage.
import { and, desc, eq, ne } from 'drizzle-orm';
import { z } from 'zod';
import { db, schema } from '../db';
import { HttpError } from './api';
import { LOCAL_IMAGE, mediaIn, releaseMedia } from './media';

const { posts, user } = schema;
const LOCALE = 'en';

// No defaults on the base shape: Zod 4 applies .default() even inside .partial(), which would wipe fields on PATCH.
const fields = z.object({
  title: z.string().trim().min(2, 'Enter a title').max(140),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and dashes').max(100),
  excerpt: z.string().trim().max(300),
  body: z.string().max(100_000),
  cover: z.string().trim().regex(LOCAL_IMAGE, 'Upload a photo').max(500).nullish().transform((v) => v || null),
  coverAlt: z.string().trim().max(200).nullish().transform((v) => v || null),
  status: z.enum(['draft', 'published']),
  publishedAt: z.iso.datetime({ offset: true }).nullable().transform((v) => (v ? new Date(v) : null)),
});
export const postSchema = fields.extend({
  excerpt: fields.shape.excerpt.default(''),
  body: fields.shape.body.default(''),
  status: fields.shape.status.default('draft'),
  publishedAt: fields.shape.publishedAt.default(null),
});
export const postPatchSchema = fields.partial();

export const listPosts = () =>
  db.select({
    id: posts.id, slug: posts.slug, title: posts.title, excerpt: posts.excerpt, cover: posts.cover,
    status: posts.status, publishedAt: posts.publishedAt, updatedAt: posts.updatedAt, authorName: user.name,
  }).from(posts).leftJoin(user, eq(user.id, posts.authorId))
    .where(eq(posts.locale, LOCALE)).orderBy(desc(posts.status), desc(posts.publishedAt), desc(posts.updatedAt));

export async function getPostById(id: string) {
  const row = await db.query.posts.findFirst({ where: eq(posts.id, id) });
  if (!row) throw new HttpError(404, 'Post not found');
  return row;
}

async function assertSlugFree(slug: string, exceptId?: string) {
  const clash = await db.query.posts.findFirst({
    where: and(eq(posts.locale, LOCALE), eq(posts.slug, slug), ...(exceptId ? [ne(posts.id, exceptId)] : [])),
  });
  if (clash) throw new HttpError(422, 'Validation failed', { slug: ['Another post already uses this address'] });
}

// A published post always has a date: the first publish stamps it, later edits keep it unless the admin sets one.
const stampPublished = (status: string | undefined, publishedAt: Date | null | undefined, current: Date | null) => {
  if (status !== 'published' || publishedAt) return publishedAt;
  return publishedAt === undefined && current ? undefined : current ?? new Date();
};

export async function createPost(input: z.infer<typeof postSchema>, authorId: string) {
  await assertSlugFree(input.slug);
  const [row] = await db.insert(posts).values({
    ...input, locale: LOCALE, authorId, publishedAt: stampPublished(input.status, input.publishedAt, null) ?? null,
  }).returning();
  return row;
}

export async function updatePost(id: string, patch: z.infer<typeof postPatchSchema>) {
  const before = await getPostById(id);
  if (patch.slug) await assertSlugFree(patch.slug, id);
  const publishedAt = stampPublished(patch.status ?? before.status, patch.publishedAt, before.publishedAt);
  const [row] = await db.update(posts).set({ ...patch, ...(publishedAt !== undefined ? { publishedAt } : {}), updatedAt: new Date() })
    .where(eq(posts.id, id)).returning();
  const dropped = [
    ...(patch.cover !== undefined && patch.cover !== before.cover ? [before.cover] : []),
    ...(patch.body !== undefined ? mediaIn(before.body).filter((u) => !patch.body!.includes(u)) : []),
  ];
  await releaseMedia(dropped);
  return row;
}

export async function deletePost(id: string) {
  const before = await getPostById(id);
  await db.delete(posts).where(eq(posts.id, id));
  await releaseMedia([before.cover, ...mediaIn(before.body)]);
}
