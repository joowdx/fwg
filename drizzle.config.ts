// Generates SQL into migrations/; apply with `wrangler d1 migrations apply fwg --local` (or --remote).
import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  dialect: 'sqlite',
  schema: './src/db/schema.ts',
  out: './migrations',
});
