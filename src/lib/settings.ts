// Shapes of the JSON stored in the `settings` table, one key each. Shared by the public site, the API and the admin.
import { z } from 'zod';

export const contactSchema = z.object({
  name: z.string().min(1),
  url: z.url(),
  phoneDisplay: z.string().min(1),
  phoneHref: z.string().min(1),
  whatsapp: z.string().min(1),
  viber: z.string().min(1),
  email: z.email(),
  facebook: z.string(),
  instagram: z.string(),
  city: z.string(),
});

export const seoSchema = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
});

export const heroSchema = z.object({
  eyebrow: z.string(),
  title: z.string().min(1),
  highlight: z.string(), // word from the title shown on the lime tag
  sub: z.string(),
  image: z.string(),
  imageAlt: z.string(),
});

export const aboutSchema = z.object({
  title: z.string().min(1),
  body: z.string(),
  image: z.string(),
  imageAlt: z.string(),
  values: z.array(z.object({ icon: z.string(), title: z.string(), body: z.string() })),
});

export const homeSchema = z.object({
  servicesTitle: z.string(),
  servicesSub: z.string(),
  moreTitle: z.string(),
  reviewsTitle: z.string(),
  faqTitle: z.string(),
  bookingTitle: z.string(),
  bookingSub: z.string(),
  contactTitle: z.string(),
  contactSub: z.string(),
});

export const settingSchemas = {
  contact: contactSchema,
  seo: seoSchema,
  hero: heroSchema,
  about: aboutSchema,
  home: homeSchema,
} as const;

export type SettingKey = keyof typeof settingSchemas;
export type Settings = { [K in SettingKey]: z.infer<(typeof settingSchemas)[K]> };
