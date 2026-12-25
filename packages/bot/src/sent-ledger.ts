import { lt } from 'drizzle-orm';
import type { Db } from '@adhan/db';
import type { PrayerName } from '@adhan/shared';
import { sentPrayers } from '@adhan/db/schema';

export interface SentLedger {
  /** Writes the targets down as sent, and answers only those nobody had written down before. */
  claim(targets: string[], day: string, prayer: PrayerName): Promise<Set<string>>;
  removeBefore(day: string): Promise<void>;
}

/**
 * The database decides who may send, so a restart in the minute of a prayer, or two bots running for a moment
 * during a deploy, never send the same prayer twice.
 */
export function createSentLedger(db: Db): SentLedger {
  return {
    async claim(targets, day, prayer) {
      if (targets.length === 0) return new Set();
      const rows = await db
        .insert(sentPrayers)
        .values(targets.map((target) => ({ target, day, prayer })))
        .onConflictDoNothing()
        .returning({ target: sentPrayers.target });
      return new Set(rows.map((row) => row.target));
    },
    async removeBefore(day) {
      await db.delete(sentPrayers).where(lt(sentPrayers.day, day));
    },
  };
}
