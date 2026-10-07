// Uploaded photos live in R2 and are served from /media/<key>. The media table is the registry of uploads;
// anything no longer referenced by content is deleted, either right away (release) or by the orphan sweep.
import { env } from 'cloudflare:workers';
import { and, eq, inArray, lt, or, sql, type SQLWrapper } from 'drizzle-orm';
import { db, schema } from '../db';
import { HttpError } from './api';

const { media, services, servicePhotos, posts, settings } = schema;

export const MEDIA_PREFIX = '/media/';
const MAX_BYTES = 10 * 1024 * 1024;
const ORPHAN_GRACE_MS = 24 * 60 * 60 * 1000; // uploads not yet saved into content get a day before the sweep

// Detect the type from the file's first bytes; the browser-supplied type is not trusted.
function sniff(b: Uint8Array): { type: string; ext: string } | null {
  const ascii = (from: number, to: number) => String.fromCharCode(...b.subarray(from, to));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { type: 'image/jpeg', ext: 'jpg' };
  if (b[0] === 0x89 && ascii(1, 4) === 'PNG') return { type: 'image/png', ext: 'png' };
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return { type: 'image/webp', ext: 'webp' };
  if (ascii(4, 8) === 'ftyp' && ['avif', 'avis'].includes(ascii(8, 12))) return { type: 'image/avif', ext: 'avif' };
  return null;
}

// Pixel size as reported by the uploader, used for width/height on <img>. Optional; out-of-range values are clamped.
export type Dims = { width: number | null; height: number | null };

export async function uploadImage(file: File, userId: string, dims: Dims = { width: null, height: null }) {
  if (file.size > MAX_BYTES) throw new HttpError(413, 'Photos must be under 10 MB');
  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = sniff(bytes.subarray(0, 16));
  if (!kind) throw new HttpError(415, 'Upload a JPEG, PNG, WebP or AVIF photo');

  const month = new Date().toISOString().slice(0, 7).replace('-', '/');
  const key = `${month}/${crypto.randomUUID()}.${kind.ext}`;
  await env.MEDIA.put(key, bytes, { httpMetadata: { contentType: kind.type, cacheControl: 'public, max-age=31536000, immutable' } });
  await db.insert(media).values({ key, contentType: kind.type, size: bytes.byteLength, uploadedBy: userId, ...dims });
  return { url: MEDIA_PREFIX + key };
}

// Upload URLs mentioned in a markdown body.
export const mediaIn = (text: string) => text.match(/\/media\/[\w./-]+/g) ?? [];

const keyOf = (url: string) => (url.startsWith(MEDIA_PREFIX) ? url.slice(MEDIA_PREFIX.length) : null);

// Whether the text column contains the URL. instr() rather than LIKE: D1 caps LIKE patterns at 50 bytes.
const contains = (col: SQLWrapper, url: SQLWrapper | string) => sql`instr(${col}, ${url}) > 0`;

// True if any content still points at the URL: service photos, covers, markdown bodies or settings JSON.
async function isReferenced(url: string) {
  const checks = await db.batch([
    db.select({ id: services.id }).from(services).where(or(eq(services.image, url), contains(services.body, url))).limit(1),
    db.select({ id: servicePhotos.id }).from(servicePhotos).where(eq(servicePhotos.url, url)).limit(1),
    db.select({ id: posts.id }).from(posts).where(or(eq(posts.cover, url), contains(posts.body, url))).limit(1),
    db.select({ key: settings.key }).from(settings).where(contains(settings.value, url)).limit(1),
  ]);
  return checks.some((rows) => rows.length > 0);
}

// Deletes the uploads behind these URLs once nothing references them. Static /images/ paths are left alone.
// Best effort: the content save has already happened, and the orphan sweep retries anything missed here.
export async function releaseMedia(urls: (string | null | undefined)[]) {
  try {
    const keys: string[] = [];
    for (const url of new Set(urls)) {
      const key = url && keyOf(url);
      if (key && !(await isReferenced(url))) keys.push(key);
    }
    if (!keys.length) return;
    await env.MEDIA.delete(keys);
    await db.delete(media).where(inArray(media.key, keys));
  } catch (err) {
    console.warn(JSON.stringify({ msg: 'media release failed', error: String(err) }));
  }
}

// Uploads that never made it into saved content, e.g. a form closed without saving.
export async function sweepOrphans(limit = 50) {
  const url = sql`(${MEDIA_PREFIX} || ${media.key})`;
  const orphans = await db.select({ key: media.key }).from(media).where(and(
    lt(media.createdAt, new Date(Date.now() - ORPHAN_GRACE_MS)),
    sql`not exists (select 1 from ${services} where ${services.image} = ${url} or ${contains(services.body, url)})`,
    sql`not exists (select 1 from ${servicePhotos} where ${servicePhotos.url} = ${url})`,
    sql`not exists (select 1 from ${posts} where ${posts.cover} = ${url} or ${contains(posts.body, url)})`,
    sql`not exists (select 1 from ${settings} where ${contains(settings.value, url)})`,
  )).limit(limit);
  if (!orphans.length) return;
  const keys = orphans.map((o) => o.key);
  await env.MEDIA.delete(keys);
  await db.delete(media).where(inArray(media.key, keys));
}

// Content may only point at our own uploads or the bundled /images/ files.
export const LOCAL_IMAGE = /^\/(media|images)\/[\w./-]+$/;
