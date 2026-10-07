import { handle, json, parseBody, requireUser } from '../../../../lib/api';
import { purgeContent } from '../../../../lib/cache';
import { deleteService, getServiceById, servicePatchSchema, updateService } from '../../../../lib/services-admin';

export const GET = handle(async (ctx) => {
  requireUser(ctx, 'admin');
  return json(await getServiceById(ctx.params.id!));
});

export const PATCH = handle(async (ctx) => {
  requireUser(ctx, 'admin');
  const row = await updateService(ctx.params.id!, await parseBody(ctx, servicePatchSchema));
  await purgeContent(ctx);
  return json(row);
});

export const DELETE = handle(async (ctx) => {
  requireUser(ctx, 'admin');
  await deleteService(ctx.params.id!);
  await purgeContent(ctx);
  return new Response(null, { status: 204 });
});
