import { z } from 'zod';
import { PRAYERS } from './constants.ts';
import type { PrayerName } from './constants.ts';
import type { Place } from './settings.ts';

const API = 'https://api.aladhan.com/v1/calendarByCity';
const TIMEOUT_MS = 10_000;

/** "HH:MM" in the place's own timezone, one per prayer. */
export type PrayerTimes = Record<PrayerName, string>;

// The service writes "04:52 (EET)".
const time = z.string().transform((value, context) => {
  const match = /^(\d{2}:\d{2})/.exec(value);
  if (match?.[1]) return match[1];
  context.addIssue({ code: 'custom', message: 'Not a time' });
  return z.NEVER;
});

const monthSchema = z.object({
  data: z.array(
    z.object({
      timings: z.object({ Fajr: time, Dhuhr: time, Asr: time, Maghrib: time, Isha: time }),
      date: z.object({ gregorian: z.object({ date: z.string().regex(/^\d{2}-\d{2}-\d{4}$/) }) }),
    }),
  ).min(28),
});

/** The place is not one the prayer time service knows. Anything else that goes wrong is an ordinary error. */
export class UnknownPlaceError extends Error {}

/** A whole month at once, by day ("2026-12-25"), so one bad moment never costs a day of prayers. */
export async function fetchMonth(
  place: Place,
  year: number,
  month: number,
  send: typeof fetch = fetch,
): Promise<Map<string, PrayerTimes>> {
  const query = new URLSearchParams({
    city: place.city,
    country: place.country,
    method: String(place.method),
    timezonestring: place.timezone,
  });
  const answer = await send(`${API}/${year}/${month}?${query}`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!answer.ok) {
    // For a place it doesn't know, the service says 503 "Geocoding is temporarily unavailable" (seen on 25 Dec 2026).
    const isUnknown = answer.status === 400 || answer.status === 404 || (await answer.text()).includes('Geocoding');
    if (isUnknown) throw new UnknownPlaceError(`${place.city}, ${place.country}`);
    throw new Error(`The prayer time service answered ${answer.status}`);
  }
  const { data } = monthSchema.parse(await answer.json());
  return new Map(
    data.map(({ timings, date }) => {
      const [day, monthNumber, yearNumber] = date.gregorian.date.split('-');
      return [`${yearNumber}-${monthNumber}-${day}`, timings];
    }),
  );
}

export function listTimes(times: PrayerTimes): { name: PrayerName; time: string }[] {
  return PRAYERS.map((name) => ({ name, time: times[name] }));
}

/** The date and minute of the day where the timezone is, such as 2026-12-25 and 316 for 05:16. */
export function localClock(timezone: string, now: Date): { day: string; minute: number } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).formatToParts(now);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((entry) => entry.type === type)?.value ?? '';
  return { day: `${part('year')}-${part('month')}-${part('day')}`, minute: Number(part('hour')) * 60 + Number(part('minute')) };
}

/** Today's times where the place is. */
export async function fetchToday(place: Place, now = new Date(), send: typeof fetch = fetch): Promise<PrayerTimes> {
  const { day } = localClock(place.timezone, now);
  const [year, month] = day.split('-').map(Number);
  const times = (await fetchMonth(place, year ?? 0, month ?? 0, send)).get(day);
  if (times === undefined) throw new Error(`The prayer time service left out ${day}`);
  return times;
}
