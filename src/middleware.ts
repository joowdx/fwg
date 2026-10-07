// Loads the session only where it matters (/api) so public pages stay cacheable. The /admin HTML is a
// static React shell that checks the session through /api, so it skips the lookup but stays uncached.
// (Prerendering the shell is not an option: its deep links need the worker's catch-all route.)
import { defineMiddleware } from 'astro:middleware';
import { auth } from './lib/auth';

const PRIVATE = /^\/(admin|api)(\/|$)/;

export const onRequest = defineMiddleware(async (context, next) => {
  context.locals.user = null;
  context.locals.session = null;
  const path = context.url.pathname;
  if (!PRIVATE.test(path) || path.startsWith('/api/auth/')) return next();

  if (path.startsWith('/api')) {
    const result = await auth.api.getSession({ headers: context.request.headers });
    if (result && !result.user.banned) {
      context.locals.user = result.user;
      context.locals.session = result.session;
    }
  }
  const res = await next();
  res.headers.set('Cache-Control', 'private, no-store');
  return res;
});
