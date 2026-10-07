// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import icon from 'astro-icon';
import cloudflare from '@astrojs/cloudflare';
import { cacheCloudflare } from '@astrojs/cloudflare/cache';
import react from '@astrojs/react';

// https://astro.build/config
export default defineConfig({
  site: 'https://www.filipinoworkers-greece.com',
  output: 'server',
  adapter: cloudflare({ imageService: 'passthrough' }),
  integrations: [icon(), react()],

  // Public pages are cached at the edge and purged by tag when the admin saves content (src/lib/cache.ts).
  cache: { provider: cacheCloudflare() },

  // Old Webador pages forward to their new homes so existing links keep working.
  redirects: {
    '/services-assortment': '/services',
    '/our-cleaning-services': '/services',
    '/about-us': '/#about',
    '/contact': '/#book',
  },

  vite: {
    plugins: [tailwindcss()],
  },
});
