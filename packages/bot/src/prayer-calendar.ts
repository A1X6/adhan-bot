import { and, inArray, lt, gte } from 'drizzle-orm';
import type { Db } from '@adhan/db';
import { prayerDays } from '@adhan/db/schema';
import { PRAYERS } from '@adhan/shared';
import { fetchMonth, localClock, UnknownPlaceError } from '@adhan/shared/prayer-times';
import type { PrayerTimes } from '@adhan/shared/prayer-times';
import type { Place } from '@adhan/shared/settings';
import type { Log } from '@adhan/shared/log';
import { inBatches } from './batches';

/** Times are fetched this many days before they are needed, so the service may be down for days. */
const DAYS_AHEAD = 5;
const FETCHES_AT_ONCE = 3;
const DAY_MS = 86_400_000;
const FIRST_WAIT_MS = 2 * 60_000;
const LONGEST_WAIT_MS = 2 * 60 * 60_000;

export interface CalendarStore {
  read(places: string[], fromDay: string): Promise<{ place: string; day: string; times: PrayerTimes }[]>;
  save(rows: { place: string; day: string; times: PrayerTimes }[]): Promise<void>;
  removeBefore(day: string): Promise<void>;
}

/** Everyone in the same city with the same method shares one set of times. */
export function placeKey({ city, country, timezone, method }: Place): string {
  return [city, country, timezone, method].map((part) => String(part).trim().toLowerCase()).join('|');
}

function daysFrom(day: string, count: number): string[] {
  const start = Date.parse(`${day}T00:00:00Z`);
  return Array.from({ length: count }, (_, index) => new Date(start + index * DAY_MS).toISOString().slice(0, 10));
}

export class PrayerCalendar {
  #times = new Map<string, Map<string, PrayerTimes>>();
  #waiting = new Map<string, { until: number; wait: number }>();

  constructor(
    private readonly store: CalendarStore,
    private readonly log: Log,
    private readonly fetchTimes: typeof fetchMonth = fetchMonth,
  ) {}

  times(place: Place, day: string): PrayerTimes | undefined {
    return this.#times.get(placeKey(place))?.get(day);
  }

  /** Makes sure every place has its next days. A place that fails is tried again soon, and then less and less often. */
  async prepare(places: Place[], now: Date): Promise<void> {
    const wanted = new Map(places.map((place) => [placeKey(place), place]));
    for (const key of this.#times.keys()) if (!wanted.has(key)) this.#times.delete(key);
    if (wanted.size === 0) return;

    if ([...wanted].some(([key, place]) => this.#missing(key, place, now).length > 0)) await this.#readSaved([...wanted.keys()], now);
    const incomplete = [...wanted].filter(
      ([key, place]) => this.#missing(key, place, now).length > 0 && (this.#waiting.get(key)?.until ?? 0) <= now.getTime(),
    );
    await inBatches(incomplete, FETCHES_AT_ONCE, ([key, place]) => this.#fetchMissing(key, place, now));
  }

  async cleanUp(now: Date): Promise<void> {
    const day = new Date(now.getTime() - 2 * DAY_MS).toISOString().slice(0, 10);
    await this.store.removeBefore(day);
    for (const days of this.#times.values()) for (const known of days.keys()) if (known < day) days.delete(known);
  }

  #missing(key: string, place: Place, now: Date): string[] {
    const known = this.#times.get(key);
    return daysFrom(localClock(place.timezone, now).day, DAYS_AHEAD).filter((day) => !known?.has(day));
  }

  #remember(key: string, day: string, times: PrayerTimes): void {
    const days = this.#times.get(key) ?? new Map<string, PrayerTimes>();
    days.set(day, times);
    this.#times.set(key, days);
  }

  async #readSaved(keys: string[], now: Date): Promise<void> {
    const from = new Date(now.getTime() - DAY_MS).toISOString().slice(0, 10);
    for (const { place, day, times } of await this.store.read(keys, from)) this.#remember(place, day, times);
  }

  async #fetchMissing(key: string, place: Place, now: Date): Promise<void> {
    const months = new Set(this.#missing(key, place, now).map((day) => day.slice(0, 7)));
    for (const month of months) {
      try {
        const [year = 0, number = 0] = month.split('-').map(Number);
        const days = await this.fetchTimes(place, year, number);
        for (const [day, times] of days) this.#remember(key, day, times);
        this.#waiting.delete(key);
        await this.store.save([...days].map(([day, times]) => ({ place: key, day, times })));
      } catch (error) {
        const wait = Math.min((this.#waiting.get(key)?.wait ?? FIRST_WAIT_MS / 2) * 2, LONGEST_WAIT_MS);
        this.#waiting.set(key, { until: now.getTime() + wait, wait });
        // Days ahead are missing for now. It only hurts someone once today's times are missing too.
        const isUrgent = !(error instanceof UnknownPlaceError) && this.times(place, localClock(place.timezone, now).day) === undefined;
        this.log(isUrgent ? 'error' : 'warn', 'times.not_fetched', { place: key, month, error: String(error) });
        return;
      }
    }
  }
}

function isComplete(times: Record<string, string>): times is PrayerTimes {
  return PRAYERS.every((prayer) => /^\d{2}:\d{2}$/.test(times[prayer] ?? ''));
}

export function createCalendarStore(db: Db): CalendarStore {
  return {
    async read(places, fromDay) {
      const rows = await db.select().from(prayerDays).where(and(inArray(prayerDays.place, places), gte(prayerDays.day, fromDay)));
      return rows.flatMap(({ place, day, times }) => (isComplete(times) ? [{ place, day, times }] : []));
    },
    async save(rows) {
      if (rows.length > 0) await db.insert(prayerDays).values(rows).onConflictDoNothing();
    },
    async removeBefore(day) {
      await db.delete(prayerDays).where(lt(prayerDays.day, day));
    },
  };
}
