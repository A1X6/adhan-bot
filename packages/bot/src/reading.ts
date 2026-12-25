import { z } from 'zod';
import { PRAYERS } from '@adhan/shared';
import type { PrayerName } from '@adhan/shared';
import type { Log } from '@adhan/shared/log';
import { SURAHS, VERSE_COUNTS } from './surahs';

const TOTAL_VERSES = 6236;
const TIMEOUT_MS = 10_000;
const DAYS_KEPT = 3;
const DAY_MS = 86_400_000;

export interface Verse {
  arabic: string;
  english: string;
  tafsir: string;
  juz: number;
}

export interface Reading {
  verses: Verse[];
  surah: { arabicName: string; englishName: string; meaning: string; revealed: string; theme: string };
  /** Such as 2:1-5. */
  range: string;
  dayOfYear: number;
  daysInYear: number;
  percentOfQuran: number;
}

const verseSchema = z.object({
  data: z.tuple([z.object({ text: z.string(), juz: z.number() }), z.object({ text: z.string() })]).rest(z.unknown()),
});
const tafsirSchema = z.object({ tafsir: z.object({ text: z.string() }) });

function yearOf(day: string): { dayOfYear: number; daysInYear: number } {
  const year = Number(day.slice(0, 4));
  const start = Date.UTC(year, 0, 1);
  return {
    dayOfYear: Math.round((Date.parse(`${day}T00:00:00Z`) - start) / DAY_MS) + 1,
    daysInYear: Math.round((Date.UTC(year + 1, 0, 1) - start) / DAY_MS),
  };
}

/** The verses of one prayer, counted 1 to 6236. The year's prayers together read the whole Quran once. */
export function versesFor(day: string, prayer: PrayerName): { first: number; last: number } {
  const { dayOfYear, daysInYear } = yearOf(day);
  const slot = (dayOfYear - 1) * PRAYERS.length + PRAYERS.indexOf(prayer);
  const slots = daysInYear * PRAYERS.length;
  const startOf = (index: number) => Math.floor((index * TOTAL_VERSES) / slots) + 1;
  return { first: startOf(slot), last: startOf(slot + 1) - 1 };
}

export function placeOfVerse(verse: number): { surah: number; ayah: number } {
  let before = 0;
  for (const [index, verses] of VERSE_COUNTS.entries()) {
    if (verse <= before + verses) return { surah: index + 1, ayah: verse - before };
    before += verses;
  }
  throw new RangeError(`There is no verse ${verse}`);
}

function rangeOf(first: number, last: number): string {
  const from = placeOfVerse(first);
  const to = placeOfVerse(last);
  if (from.surah !== to.surah) return `${from.surah}:${from.ayah} — ${to.surah}:${to.ayah}`;
  return from.ayah === to.ayah ? `${from.surah}:${from.ayah}` : `${from.surah}:${from.ayah}-${to.ayah}`;
}

/** Each reading is the same for everyone, so it is fetched once, ahead of its prayer, and kept for a few days. */
export class Readings {
  #known = new Map<string, Promise<Reading | null>>();

  constructor(
    private readonly log: Log,
    private readonly send: typeof fetch = fetch,
  ) {}

  /** The reading, or null when the Quran services can't be reached. A failure is tried again the next time. */
  get(day: string, prayer: PrayerName): Promise<Reading | null> {
    const key = `${day} ${prayer}`;
    const known = this.#known.get(key);
    if (known) return known;
    const reading = this.#load(day, prayer).catch((error: unknown) => {
      this.#known.delete(key);
      this.log('warn', 'reading.not_fetched', { day, prayer, error: String(error) });
      return null;
    });
    this.#known.set(key, reading);
    this.#forgetOld();
    return reading;
  }

  #forgetOld(): void {
    const surplus = this.#known.size - DAYS_KEPT * PRAYERS.length;
    for (const key of [...this.#known.keys()].sort().slice(0, Math.max(0, surplus))) this.#known.delete(key);
  }

  async #load(day: string, prayer: PrayerName): Promise<Reading> {
    const { first, last } = versesFor(day, prayer);
    const numbers = Array.from({ length: last - first + 1 }, (_, index) => first + index);
    const verses = await Promise.all(numbers.map((number) => this.#verse(number)));
    const [arabicName, englishName, meaning, revealed, theme] = SURAHS[placeOfVerse(first).surah - 1]!;
    return {
      verses,
      surah: { arabicName, englishName, meaning, revealed, theme },
      range: rangeOf(first, last),
      ...yearOf(day),
      percentOfQuran: Math.round((last / TOTAL_VERSES) * 1000) / 10,
    };
  }

  async #verse(number: number): Promise<Verse> {
    const { surah, ayah } = placeOfVerse(number);
    const [text, tafsir] = await Promise.all([
      this.#json(`https://api.alquran.cloud/v1/ayah/${number}/editions/quran-uthmani,en.sahih`, verseSchema),
      // The explanation is an extra: without it the verse still goes out.
      this.#json(`https://api.quran.com/api/v4/tafsirs/14/by_ayah/${surah}:${ayah}`, tafsirSchema).catch(() => null),
    ]);
    const [arabic, english] = text.data;
    return {
      arabic: arabic.text,
      english: english.text,
      juz: arabic.juz,
      tafsir: tafsir?.tafsir.text.replace(/<[^>]+>/g, '').trim() ?? '',
    };
  }

  async #json<Shape>(url: string, shape: z.ZodType<Shape>): Promise<Shape> {
    const answer = await this.send(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!answer.ok) throw new Error(`${new URL(url).host} answered ${answer.status}`);
    return shape.parse(await answer.json());
  }
}
