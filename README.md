# fwg

Website and booking admin for Filipino Workers (cleaning services, Athens).

One Cloudflare Worker serves everything:

- Public site: Astro pages rendered from D1 and cached at the edge. Every admin save purges the cache.
- Admin: a React app at `/admin`.
  - Admins manage bookings, the calendar, the team, services, reviews, FAQ, the blog and site settings.
  - Staff see and complete their own jobs.
- JSON API: `src/pages/api/`. Authorization is checked on every endpoint.

| Piece | Cloudflare product |
| --- | --- |
| Content, bookings, users | D1 (`DB`), schema in `src/db/schema.ts`, migrations in `migrations/` |
| Uploaded photos | R2 (`MEDIA`), served from `/media/...` |
| Sign-in | Better Auth (email + password), roles `admin` and `staff` |
| Booking and invite emails | Email Sending (`EMAIL`) |
| Booking form bot check | Turnstile |

## Local development

```bash
npm install
cp .dev.vars.example .dev.vars   # then set BETTER_AUTH_SECRET: openssl rand -base64 32
npm run db:migrate               # local D1
npm run db:seed                  # services, reviews, FAQ and settings
npm run create-admin -- "Your Name" you@example.com
npm run dev                      # http://localhost:4321
```

`create-admin` prints a link for setting the password. Open it, then sign in at `/admin`. You can also type `admin` anywhere on the public site to get there.

Local dev uses simulated D1 and R2 (stored in `.wrangler/`) and Cloudflare's always-pass Turnstile test keys. Emails aren't sent; they're logged to the console.

Schema changes: edit `src/db/schema.ts`, then run `npm run db:generate -- --name what_changed` and `npm run db:migrate`.

Checks: `npm run check` (types) and `npm run build`.

## Content

- Editable in the admin and stored in D1:
  - Services, with a main photo and a showcase gallery.
  - Reviews, FAQ and blog posts.
  - Contact details, home page and About text, search engine text.
- Fixed interface text (buttons, labels, nav) lives in `src/content/en.ts`.
- Every content table has a `locale` column, ready for Greek.
- Photos are resized to WebP in the browser before upload. A photo is deleted from R2 once nothing references it, whether it was removed from a service, post or setting, or its service or post was deleted. Uploads never saved anywhere are swept after 24 hours.

## Bookings

1. A visitor sends a request from the booking form: date, time window, address and contact. The admin gets an email, and so does the customer if they gave an address.
2. In Bookings or the Calendar, an admin sets the exact time, assigns staff and confirms. The customer gets a confirmation email.
3. Staff see the job under My jobs and mark it completed.

Every change is recorded in the booking's history.

## First deploy

Ask before running any of these: they create paid resources or change production.

1. Create the resources and put the D1 `database_id` into `wrangler.jsonc`:
   ```bash
   npx wrangler d1 create fwg
   ```
   ```bash
   npx wrangler r2 bucket create fwg-media
   ```
2. Email Sending: onboard the domain, then check that `MAIL_FROM` in `wrangler.jsonc` uses it.
   ```bash
   npx wrangler email sending enable filipinoworkers-greece.com
   ```
3. Turnstile: create a widget for `filipinoworkers-greece.com` and `www.filipinoworkers-greece.com` and put its site key in `TURNSTILE_SITE_KEY`.
4. Secrets: each command prompts for the value.
   ```bash
   npx wrangler secret put BETTER_AUTH_SECRET
   ```
   ```bash
   npx wrangler secret put TURNSTILE_SECRET_KEY
   ```
5. Database:
   ```bash
   npm run db:migrate:remote
   ```
   ```bash
   npm run db:seed:remote
   ```
   ```bash
   npm run create-admin -- "Name" email@example.com --remote
   ```
6. Deploy, then attach the custom domain to the `fwg` Worker in the dashboard:
   ```bash
   npm run deploy
   ```

Later deploys: run `npm run db:migrate:remote` if there are new migrations, then `npm run deploy`. After every deploy, open admin Settings and press **Clear site cache**: public pages stay cached at the edge for a day, so without it visitors keep getting pages rendered by the old code.
