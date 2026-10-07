// Loads the session only where it matters (/admin, /api) so public pages stay cacheable.
import { defineMiddleware } from 'astro:middleware';
import { auth } from './lib/auth';

const PRIVATE = /^\/(admin|api)(\/|$)/;

export const onRequest = defineMiddleware(async (context, next) => {
  context.locals.user = null;
  context.locals.session = null;
  if (!PRIVATE.test(context.url.pathname) || context.url.pathname.startsWith('/api/auth/')) return next();

  const result = await auth.api.getSession({ headers: context.request.headers });
  if (result && !result.user.banned) {
    context.locals.user = result.user;
    context.locals.session = result.session;
  }
  const res = await next();
  res.headers.set('Cache-Control', 'private, no-store');
  return res;
});
