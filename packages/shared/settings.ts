import { z } from 'zod';
import { ADHAN_OPTIONS, CALCULATION_METHODS, DEFAULT_ADHAN_URLS, PRAYERS } from './constants.ts';
import type { PrayerName } from './constants.ts';

function isTimezone(value: string): boolean {
  try {
    new Intl.DateTimeFormat('en', { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

const placeName = z.string().trim().min(1).max(80);

/** Where someone prays, and how their prayer times are calculated. */
export const placeSchema = z.object({
  city: placeName,
  country: placeName,
  timezone: z.string().min(1).max(60).refine(isTimezone, 'Unknown timezone'),
  method: z.number().int().refine((value) => CALCULATION_METHODS.some((method) => method.value === value), 'Unknown method'),
});
export type Place = z.infer<typeof placeSchema>;

/** Discord's ids are numbers too long for JavaScript, so they stay text. */
export const discordIdSchema = z.string().regex(/^\d{17,20}$/, 'Not a Discord id');

const recordingSchema = z.string().refine((value) => ADHAN_OPTIONS.some((option) => option.value === value), 'Unknown recording');
export const recordingsSchema = z.partialRecord(z.enum(PRAYERS), recordingSchema);

export type Recordings = Record<PrayerName, string>;

/** Every prayer gets a known recording: a missing or old one falls back to the default. */
export function readRecordings(saved: unknown): Recordings {
  const values = z.record(z.string(), z.unknown()).safeParse(saved).data ?? {};
  const recordings = { ...DEFAULT_ADHAN_URLS };
  for (const prayer of PRAYERS) {
    const known = recordingSchema.safeParse(values[prayer]);
    if (known.success) recordings[prayer] = known.data;
  }
  return recordings;
}

export const serverSettingsSchema = placeSchema.extend({
  alertChannelId: discordIdSchema.nullable(),
  recordings: recordingsSchema,
});

export const personSettingsSchema = placeSchema.extend({ enabled: z.boolean() });
