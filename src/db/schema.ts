// D1 schema. Auth tables follow Better Auth's core + admin plugin shape; the rest is site content and bookings.
import { sql } from 'drizzle-orm';
import { index, integer, primaryKey, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

const id = () => text('id').primaryKey().$defaultFn(() => crypto.randomUUID());
const createdAt = () => integer('created_at', { mode: 'timestamp_ms' }).notNull().default(sql`(unixepoch() * 1000)`);
const updatedAt = () =>
  integer('updated_at', { mode: 'timestamp_ms' }).notNull().default(sql`(unixepoch() * 1000)`).$onUpdate(() => new Date());

// ---------- Auth (Better Auth) ----------

export const user = sqliteTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: integer('email_verified', { mode: 'boolean' }).notNull().default(false),
  image: text('image'),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  // admin plugin
  role: text('role').notNull().default('staff'),
  banned: integer('banned', { mode: 'boolean' }).default(false),
  banReason: text('ban_reason'),
  banExpires: integer('ban_expires', { mode: 'timestamp_ms' }),
  // ours
  phone: text('phone'),
  color: text('color'),
});

export const session = sqliteTable('session', {
  id: text('id').primaryKey(),
  expiresAt: integer('expires_at', { mode: 'timestamp_ms' }).notNull(),
  token: text('token').notNull().unique(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  ipAddress: text('ip_address'),
  userAgent: text('user_agent'),
  userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
  impersonatedBy: text('impersonated_by'),
}, (t) => [index('session_user_idx').on(t.userId)]);

export const account = sqliteTable('account', {
  id: text('id').primaryKey(),
  accountId: text('account_id').notNull(),
  providerId: text('provider_id').notNull(),
  userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
  accessToken: text('access_token'),
  refreshToken: text('refresh_token'),
  idToken: text('id_token'),
  accessTokenExpiresAt: integer('access_token_expires_at', { mode: 'timestamp_ms' }),
  refreshTokenExpiresAt: integer('refresh_token_expires_at', { mode: 'timestamp_ms' }),
  scope: text('scope'),
  password: text('password'),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [index('account_user_idx').on(t.userId)]);

export const verification = sqliteTable('verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: integer('expires_at', { mode: 'timestamp_ms' }).notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [index('verification_identifier_idx').on(t.identifier)]);

// ---------- Content ----------

export const services = sqliteTable('services', {
  id: id(),
  locale: text('locale').notNull().default('en'),
  slug: text('slug').notNull(),
  title: text('title').notNull(),
  summary: text('summary').notNull().default(''),
  body: text('body').notNull().default(''), // markdown
  image: text('image'),
  imageAlt: text('image_alt'),
  featured: integer('featured', { mode: 'boolean' }).notNull().default(false),
  active: integer('active', { mode: 'boolean' }).notNull().default(true),
  durationMin: integer('duration_min'),
  sort: integer('sort').notNull().default(0),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [uniqueIndex('services_locale_slug_idx').on(t.locale, t.slug), index('services_list_idx').on(t.locale, t.active, t.sort)]);

// Showcase photos on a service's page, in display order.
export const servicePhotos = sqliteTable('service_photos', {
  id: id(),
  serviceId: text('service_id').notNull().references(() => services.id, { onDelete: 'cascade' }),
  url: text('url').notNull(),
  alt: text('alt'),
  sort: integer('sort').notNull().default(0),
}, (t) => [index('service_photos_service_idx').on(t.serviceId, t.sort)]);

export const testimonials = sqliteTable('testimonials', {
  id: id(),
  locale: text('locale').notNull().default('en'),
  quote: text('quote').notNull(),
  name: text('name').notNull(),
  role: text('role'),
  rating: integer('rating'),
  featured: integer('featured', { mode: 'boolean' }).notNull().default(false),
  published: integer('published', { mode: 'boolean' }).notNull().default(true),
  sort: integer('sort').notNull().default(0),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [index('testimonials_list_idx').on(t.locale, t.published, t.sort)]);

export const faqs = sqliteTable('faqs', {
  id: id(),
  locale: text('locale').notNull().default('en'),
  question: text('question').notNull(),
  answer: text('answer').notNull(),
  published: integer('published', { mode: 'boolean' }).notNull().default(true),
  sort: integer('sort').notNull().default(0),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [index('faqs_list_idx').on(t.locale, t.published, t.sort)]);

export const posts = sqliteTable('posts', {
  id: id(),
  locale: text('locale').notNull().default('en'),
  slug: text('slug').notNull(),
  title: text('title').notNull(),
  excerpt: text('excerpt').notNull().default(''),
  body: text('body').notNull().default(''), // markdown
  cover: text('cover'),
  coverAlt: text('cover_alt'),
  status: text('status', { enum: ['draft', 'published'] }).notNull().default('draft'),
  publishedAt: integer('published_at', { mode: 'timestamp_ms' }),
  authorId: text('author_id').references(() => user.id, { onDelete: 'set null' }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [uniqueIndex('posts_locale_slug_idx').on(t.locale, t.slug), index('posts_status_idx').on(t.status, t.publishedAt)]);

// Editable copy that isn't a list: contact details, hero, about. Value is JSON, shape per key in src/lib/settings.ts.
export const settings = sqliteTable('settings', {
  key: text('key').notNull(),
  locale: text('locale').notNull().default('en'),
  value: text('value', { mode: 'json' }).notNull(),
  updatedAt: updatedAt(),
}, (t) => [primaryKey({ columns: [t.key, t.locale] })]);

// ---------- Bookings ----------

export const BOOKING_STATUSES = ['pending', 'confirmed', 'completed', 'cancelled'] as const;
export const TIME_WINDOWS = ['morning', 'afternoon', 'evening', 'flexible'] as const;

export const bookings = sqliteTable('bookings', {
  id: id(),
  ref: text('ref').notNull().unique(), // short code shown to the customer
  status: text('status', { enum: BOOKING_STATUSES }).notNull().default('pending'),
  serviceId: text('service_id').references(() => services.id, { onDelete: 'set null' }),
  serviceName: text('service_name'), // snapshot, survives service edits
  customerName: text('customer_name').notNull(),
  customerEmail: text('customer_email'),
  customerPhone: text('customer_phone').notNull(),
  address: text('address').notNull(),
  area: text('area'),
  notes: text('notes'),
  preferredDate: text('preferred_date').notNull(), // YYYY-MM-DD, Athens local
  timeWindow: text('time_window', { enum: TIME_WINDOWS }).notNull().default('flexible'),
  scheduledStart: integer('scheduled_start', { mode: 'timestamp_ms' }),
  scheduledEnd: integer('scheduled_end', { mode: 'timestamp_ms' }),
  adminNotes: text('admin_notes'),
  source: text('source').notNull().default('website'),
  // List order, in ms: the scheduled start, else the preferred date. Every write keeps it in step (sortAt in src/lib/bookings.ts).
  sortAt: integer('sort_at').notNull().default(0),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [
  index('bookings_status_idx').on(t.status), index('bookings_start_idx').on(t.scheduledStart), index('bookings_preferred_idx').on(t.preferredDate),
  index('bookings_sort_idx').on(t.sortAt),
]);

export const bookingStaff = sqliteTable('booking_staff', {
  bookingId: text('booking_id').notNull().references(() => bookings.id, { onDelete: 'cascade' }),
  userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
}, (t) => [primaryKey({ columns: [t.bookingId, t.userId] }), index('booking_staff_user_idx').on(t.userId)]);

export const bookingEvents = sqliteTable('booking_events', {
  id: id(),
  bookingId: text('booking_id').notNull().references(() => bookings.id, { onDelete: 'cascade' }),
  actorId: text('actor_id').references(() => user.id, { onDelete: 'set null' }),
  type: text('type').notNull(), // created | status | assigned | scheduled | edited
  data: text('data', { mode: 'json' }),
  createdAt: createdAt(),
}, (t) => [index('booking_events_booking_idx').on(t.bookingId)]);

// Simple fixed-window rate limit for public endpoints.
export const rateLimits = sqliteTable('rate_limits', {
  key: text('key').primaryKey(),
  count: integer('count').notNull(),
  windowStart: integer('window_start').notNull(),
});

// ---------- Media ----------

// Every file uploaded to R2. A row with nothing referencing its URL is an orphan and gets deleted (src/lib/media.ts).
export const media = sqliteTable('media', {
  key: text('key').primaryKey(), // R2 object key; public URL is /media/<key>
  contentType: text('content_type').notNull(),
  size: integer('size').notNull(),
  width: integer('width'), // pixels, as reported by the uploader; null for older uploads
  height: integer('height'),
  uploadedBy: text('uploaded_by').references(() => user.id, { onDelete: 'set null' }),
  createdAt: createdAt(),
}, (t) => [index('media_created_idx').on(t.createdAt)]);
