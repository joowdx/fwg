// Server-side Turnstile Siteverify. Fails closed on any network or response problem.
import { env } from 'cloudflare:workers';

interface SiteverifyResult {
  success: boolean;
  action?: string;
  hostname?: string;
  'error-codes'?: string[];
  metadata?: { result_with_testing_key?: boolean };
}

const hostnames = new Set(env.TURNSTILE_HOSTNAMES.split(',').map((h) => h.trim()).filter(Boolean));

export async function verifyTurnstile(token: unknown, action: string, ip: string | null): Promise<boolean> {
  if (typeof token !== 'string' || token.length === 0 || token.length > 2048 || hostnames.size === 0) return false;

  let result: SiteverifyResult;
  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      signal: AbortSignal.timeout(10_000),
      body: new URLSearchParams({ secret: env.TURNSTILE_SECRET_KEY, response: token, ...(ip ? { remoteip: ip } : {}) }),
    });
    if (!res.ok) throw new Error(`siteverify ${res.status}`);
    result = await res.json();
  } catch (err) {
    console.warn(JSON.stringify({ msg: 'turnstile siteverify failed', error: String(err) }));
    return false;
  }

  // Cloudflare's test keys report no action; their hostname (example.com) is only allowlisted in local dev.
  const actionOk = result.action === action || result.metadata?.result_with_testing_key === true;
  return result.success === true && actionOk && hostnames.has(result.hostname ?? '');
}
