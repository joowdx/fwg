import { handle, json, requireUser } from '../../../../lib/api';
import { getSettings } from '../../../../lib/content';

export const GET = handle(async (ctx) => {
  requireUser(ctx, 'admin');
  return json(await getSettings());
});
