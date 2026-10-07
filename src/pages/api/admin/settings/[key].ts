import { handle, HttpError, json, parseBody, requireUser } from '../../../../lib/api';
import { purgeContent } from '../../../../lib/cache';
import { inputSchemas, isSettingKey, saveSetting } from '../../../../lib/settings-admin';

export const PUT = handle(async (ctx) => {
  requireUser(ctx, 'admin');
  const key = ctx.params.key;
  if (!isSettingKey(key)) throw new HttpError(404, 'Unknown setting');
  const value = await saveSetting(key, (await parseBody(ctx, inputSchemas[key])) as Record<string, unknown>);
  await purgeContent(ctx);
  return json(value);
});
