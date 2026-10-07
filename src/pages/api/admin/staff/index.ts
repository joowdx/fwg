import { handle, json, parseBody, requireUser } from '../../../../lib/api';
import { createStaff, listStaff, staffCreateSchema } from '../../../../lib/staff';

export const GET = handle(async (ctx) => {
  requireUser(ctx, 'admin');
  return json(await listStaff());
});

export const POST = handle(async (ctx) => {
  requireUser(ctx, 'admin');
  return json(await createStaff(await parseBody(ctx, staffCreateSchema)), { status: 201 });
});
