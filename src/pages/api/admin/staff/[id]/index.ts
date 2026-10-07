import { handle, json, parseBody, requireUser } from '../../../../../lib/api';
import { staffPatchSchema, updateStaff } from '../../../../../lib/staff';

export const PATCH = handle(async (ctx) => {
  const me = requireUser(ctx, 'admin');
  return json(await updateStaff(ctx.params.id!, await parseBody(ctx, staffPatchSchema), me.id));
});
