// Fixed-window limiter stored in D1. Good enough for a low-traffic public form; not a DDoS defence.
import { sql } from 'drizzle-orm';
import { db, schema } from '../db';

export async function rateLimit(key: string, limit: number, windowSec: number): Promise<boolean> {
  const now = Math.floor(Date.now() / 1000);
  const start = now - (now % windowSec);
  const [row] = await db.insert(schema.rateLimits)
    .values({ key, count: 1, windowStart: start })
    .onConflictDoUpdate({
      target: schema.rateLimits.key,
      set: {
        count: sql`CASE WHEN ${schema.rateLimits.windowStart} = ${start} THEN ${schema.rateLimits.count} + 1 ELSE 1 END`,
        windowStart: start,
      },
    })
    .returning({ count: schema.rateLimits.count });
  return row.count <= limit;
}
