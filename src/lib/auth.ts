// Better Auth: email + password only, no public sign-up. Admins create staff and share a set-password
// link (by WhatsApp; no email is sent). A forgotten password gets a new link from an admin the same way.
import { env } from 'cloudflare:workers';
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { admin } from 'better-auth/plugins';
import { db, schema } from '../db';
import { hashPassword, verifyPassword } from './password';

export const auth = betterAuth({
  baseURL: env.BETTER_AUTH_URL,
  // Other addresses the site is served from (bare domain, workers.dev); BETTER_AUTH_URL is trusted already.
  trustedOrigins: (env.AUTH_TRUSTED_ORIGINS ?? '').split(',').map((o) => o.trim()).filter(Boolean),
  secret: env.BETTER_AUTH_SECRET,
  basePath: '/api/auth',
  database: drizzleAdapter(db, { provider: 'sqlite', schema }),
  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
    minPasswordLength: 10,
    revokeSessionsOnPasswordReset: true,
    resetPasswordTokenExpiresIn: 60 * 60 * 24 * 3, // invites need a few days
    password: { hash: hashPassword, verify: verifyPassword },
  },
  user: {
    additionalFields: {
      phone: { type: 'string', required: false },
      color: { type: 'string', required: false },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30,
    updateAge: 60 * 60 * 24,
    // No cookie cache: role and ban changes must apply on the next request, and one D1 read per request is cheap here.
    cookieCache: { enabled: false },
  },
  plugins: [admin({ defaultRole: 'staff', adminRoles: ['admin'] })],
});

export type Session = typeof auth.$Infer.Session;
