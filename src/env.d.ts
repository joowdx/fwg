/// <reference types="astro/client" />

// Secrets live in .dev.vars / `wrangler secret put`, so `wrangler types` does not emit them.
interface Env {
  BETTER_AUTH_SECRET: string;
  TURNSTILE_SECRET_KEY: string;
}
declare namespace Cloudflare {
  interface Env {
    BETTER_AUTH_SECRET: string;
    TURNSTILE_SECRET_KEY: string;
  }
}

declare namespace App {
  interface Locals {
    user: import('./lib/auth').Session['user'] | null;
    session: import('./lib/auth').Session['session'] | null;
  }
}
