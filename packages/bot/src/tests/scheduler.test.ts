import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DEFAULT_ADHAN_URLS } from '@adhan/shared';
import type { PrayerName } from '@adhan/shared';
import type { PrayerTimes } from '@adhan/shared/prayer-times';
import { Scheduler } from '../scheduler';
import type { SentLedger } from '../sent-ledger';
import type { PersonSettings, ServerSettings } from '../settings-store';

const cairo = { city: 'Cairo', country: 'Egypt', timezone: 'Africa/Cairo', method: 5 };
const riyadh = { city: 'Riyadh', country: 'Saudi Arabia', timezone: 'Asia/Riyadh', method: 4 };
const TIMES: PrayerTimes = { Fajr: '05:16', Dhuhr: '11:55', Asr: '14:43', Maghrib: '17:02', Isha: '18:25' };
const server = (serverId: string, place = cairo): ServerSettings => ({ ...place, serverId, alertChannelId: '1'.repeat(18), recordings: { ...DEFAULT_ADHAN_URLS } });
const person = (personId: string, place = cairo): PersonSettings => ({ ...place, personId, enabled: true });
const at = (time: string) => new Date(`2026-12-25T${time}:00Z`); // Cairo is two hours ahead of this, Riyadh three

function memoryLedger(): SentLedger {
  const sent = new Set<string>();
  return {
    async claim(targets, day, prayer) {
      const mine = targets.filter((target) => !sent.has(`${target} ${day} ${prayer}`));
      for (const target of mine) sent.add(`${target} ${day} ${prayer}`);
      return new Set(mine);
    },
    removeBefore: async () => undefined,
  };
}

function setUp(options: { servers?: ServerSettings[]; people?: PersonSettings[]; times?: PrayerTimes | undefined; ledger?: SentLedger } = {}) {
  const messages: string[] = [];
  const played: string[] = [];
  const asked: string[] = [];
  const scheduler = new Scheduler({
    settings: { servers: () => options.servers ?? [], people: () => options.people ?? [] },
    calendar: { prepare: async () => undefined, cleanUp: async () => undefined, times: () => ('times' in options ? options.times : TIMES) },
    readings: {
      get: async (day: string, prayer: PrayerName) => {
        asked.push(`${day} ${prayer}`);
        return null;
      },
    },
    ledger: options.ledger ?? memoryLedger(),
    delivery: {
      toServer: async ({ serverId }, [call]) => void messages.push(`${serverId} ${call?.data.description}`),
      toPerson: async ({ personId }, [call]) => void messages.push(`${personId} ${call?.data.description}`),
    },
    audio: { playInServers: async (jobs) => void played.push(...jobs.map((job) => `${job.serverId} ${job.recording.split('/').pop()}`)) },
    log: () => undefined,
  });
  return { scheduler, messages, played, asked };
}

describe('the scheduler', () => {
  it('sends a prayer to servers and people in its minute, and plays the recording of that prayer', async () => {
    const { scheduler, messages, played } = setUp({ servers: [server('a')], people: [person('b')] });
    await scheduler.tick(at('09:54'));
    assert.deepEqual(messages, []);
    await scheduler.tick(at('09:55'));
    assert.deepEqual(messages, ["a It's time for **Dhuhr** prayer", "b It's time for **Dhuhr** prayer"]);
    assert.deepEqual(played, ['a a4.mp3']);
  });

  it('sends it once, however often it looks, also with two bots running at the same moment', async () => {
    const ledger = memoryLedger();
    const first = setUp({ servers: [server('a')], ledger });
    const second = setUp({ servers: [server('a')], ledger });
    await Promise.all([first.scheduler.tick(at('09:55')), second.scheduler.tick(at('09:55')), first.scheduler.tick(at('09:55'))]);
    await first.scheduler.tick(at('09:56'));
    assert.equal(first.messages.length + second.messages.length, 1);
  });

  it('still sends a prayer up to three minutes late, and not after that', async () => {
    const late = setUp({ servers: [server('a')] });
    await late.scheduler.tick(at('09:58'));
    assert.equal(late.messages.length, 1);
    const tooLate = setUp({ servers: [server('a')] });
    await tooLate.scheduler.tick(at('09:59'));
    assert.deepEqual(tooLate.messages, []);
  });

  it('follows the clock of each place', async () => {
    const { scheduler, messages } = setUp({ servers: [server('cairo'), server('riyadh', riyadh)] });
    await scheduler.tick(at('08:55')); // 11:55 in Riyadh, 10:55 in Cairo
    assert.deepEqual(messages, ["riyadh It's time for **Dhuhr** prayer"]);
  });

  it('fetches the reading before the prayer', async () => {
    const { scheduler, asked, messages } = setUp({ servers: [server('a')] });
    await scheduler.tick(at('09:30'));
    assert.deepEqual(asked, ['2026-12-25 Dhuhr']);
    assert.deepEqual(messages, []);
  });

  it('stays quiet for a place without known times', async () => {
    const { scheduler, messages } = setUp({ servers: [server('a')], times: undefined });
    await scheduler.tick(at('09:55'));
    assert.deepEqual(messages, []);
  });
});
