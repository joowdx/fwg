// Admin writes to the settings table. Each key is validated against its shape; a replaced photo is released.
import { z } from 'zod';
import { db, schema } from '../db';
import { HttpError } from './api';
import { getSettings } from './content';
import { LOCAL_IMAGE, releaseMedia } from './media';
import { settingSchemas, type SettingKey } from './settings';

const { settings } = schema;
const LOCALE = 'en';

export const isSettingKey = (k: string | undefined): k is SettingKey => !!k && k in settingSchemas;

// Keys with a photo must point at an upload or a bundled image.
const withPhoto = (s: z.ZodObject) => s.extend({ image: z.string().regex(LOCAL_IMAGE, 'Upload a photo') });
export const inputSchemas: Record<SettingKey, z.ZodType> = {
  ...settingSchemas,
  hero: withPhoto(settingSchemas.hero),
  about: withPhoto(settingSchemas.about),
};

export async function saveSetting(key: SettingKey, value: Record<string, unknown>) {
  const before = (await getSettings())[key] as Record<string, unknown> | undefined;
  const [row] = await db.insert(settings).values({ key, locale: LOCALE, value })
    .onConflictDoUpdate({ target: [settings.key, settings.locale], set: { value, updatedAt: new Date() } })
    .returning();
  if (!row) throw new HttpError(500, 'Could not save');
  if (typeof before?.image === 'string' && before.image !== value.image) await releaseMedia([before.image]);
  return row.value;
}
