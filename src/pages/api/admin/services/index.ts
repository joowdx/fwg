import { handle, json, parseBody, requireUser } from '../../../../lib/api';
import { purgeContent } from '../../../../lib/cache';
import { createService, listServices, serviceSchema } from '../../../../lib/services-admin';

// Admins get full rows for the services screen; staff only need options for booking forms.
export const GET = handle(async (ctx) => {
  const me = requireUser(ctx);
  const rows = await listServices();
  return json(me.role === 'admin' ? rows : rows.map(({ id, title, active, durationMin }) => ({ id, title, active, durationMin })));
});

export const POST = handle(async (ctx) => {
  requireUser(ctx, 'admin');
  const row = await createService(await parseBody(ctx, serviceSchema));
  await purgeContent(ctx);
  return json(row, { status: 201 });
});
