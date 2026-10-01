# fwg

Static site for Filipino Workers (cleaning services, Athens). Astro + Tailwind v4.

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # outputs dist/, deploy to Netlify / Vercel / Cloudflare Pages
```

- Copy: `src/content/en.ts` (add `el.ts` with the same shape for Greek).
- Contact details and booking link: `src/site.ts`.

## Google Calendar booking

1. In Google Calendar (filipinoworkers2025@gmail.com): Create > Appointment schedule.
2. Set duration, available hours and buffer time, then Save.
3. Open the schedule > Share > copy the booking page link.
4. Paste it into `bookingUrl` in `src/site.ts` and rebuild.

While `bookingUrl` is empty, the booking section shows WhatsApp / Viber / Call instead.
