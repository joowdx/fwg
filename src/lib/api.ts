// Helpers for JSON endpoints under src/pages/api/. Authorization lives here, never only in the admin UI.
import type { APIContext } from 'astro';
import { z } from 'zod';

export class HttpError extends Error {
  constructor(public status: number, message: string, public details?: unknown) {
    super(message);
  }
}

export const json = (data: unknown, init: ResponseInit = {}) =>
  new Response(JSON.stringify(data), {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init.headers },
  });

export type Role = 'admin' | 'staff';

export function requireUser(ctx: APIContext, role?: Role) {
  const user = ctx.locals.user;
  if (!user) throw new HttpError(401, 'Not signed in');
  if (role === 'admin' && user.role !== 'admin') throw new HttpError(403, 'Admins only');
  return user;
}

export async function parseBody<T extends z.ZodType>(ctx: APIContext, schema: T): Promise<z.infer<T>> {
  let raw: unknown;
  try {
    raw = await ctx.request.json();
  } catch {
    throw new HttpError(400, 'Invalid JSON');
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) throw new HttpError(422, 'Validation failed', z.flattenError(parsed.error).fieldErrors);
  return parsed.data;
}

// Query-string counterpart of parseBody: bad parameters are a 422, not a 500.
export function parseQuery<T extends z.ZodType>(schema: T, url: URL): z.infer<T> {
  const parsed = schema.safeParse(Object.fromEntries(url.searchParams));
  if (!parsed.success) throw new HttpError(422, 'Validation failed', z.flattenError(parsed.error).fieldErrors);
  return parsed.data;
}

// Wraps a handler so thrown HttpErrors become JSON responses and anything else is logged as a 500.
export function handle(fn: (ctx: APIContext) => Promise<Response> | Response) {
  return async (ctx: APIContext) => {
    try {
      return await fn(ctx);
    } catch (err) {
      if (err instanceof HttpError) return json({ error: err.message, details: err.details }, { status: err.status });
      console.error(JSON.stringify({ msg: 'api error', path: ctx.url.pathname, error: String(err), stack: (err as Error)?.stack }));
      return json({ error: 'Server error' }, { status: 500 });
    }
  };
}

// Runs work after the response when deployed; awaits it locally where there is no execution context.
export async function background(ctx: APIContext, work: Promise<unknown>) {
  if (ctx.locals.cfContext) ctx.locals.cfContext.waitUntil(work);
  else await work;
}
