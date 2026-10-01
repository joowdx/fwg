// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import icon from 'astro-icon';

// https://astro.build/config
export default defineConfig({
  site: 'https://www.filipinoworkers-greece.com',
  integrations: [icon()],
  // Old Webador pages forward to the matching section so existing links keep working.
  redirects: {
    '/services-assortment': '/#services',
    '/our-cleaning-services': '/#services',
    '/about-us': '/#about',
    '/testimonials': '/#reviews',
    '/contact': '/#book',
    '/blog': '/',
  },
  vite: {
    plugins: [tailwindcss()],
  },
});
