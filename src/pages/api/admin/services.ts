import { asc } from 'drizzle-orm';
import { db, schema } from '../../../db';
import { handle, json, requireUser } from '../../../lib/api';

// Service options for booking forms. Full CRUD comes with the content screens.
export const GET = handle(async (ctx) => {
  requireUser(ctx);
  return json(await db.select({ id: schema.services.id, title: schema.services.title, active: schema.services.active, durationMin: schema.services.durationMin })
    .from(schema.services).orderBy(asc(schema.services.sort)));
});
