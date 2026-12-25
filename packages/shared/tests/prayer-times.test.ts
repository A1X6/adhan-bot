import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { fetchMonth, fetchToday, localClock, UnknownPlaceError } from '../prayer-times.ts';

const cairo = { city: 'Cairo', country: 'Egypt', timezone: 'Africa/Cairo', method: 5 };
const timings = { Fajr: '05:16 (EET)', Dhuhr: '11:55 (EET)', Asr: '14:43 (EET)', Maghrib: '17:02 (EET)', Isha: '18:25 (EET)' };
const month = { data: Array.from({ length: 31 }, (_, index) => ({ timings, date: { gregorian: { date: `${String(index + 1).padStart(2, '0')}-12-2026` } } })) };
const answering = (body: unknown, status = 200) => async () => new Response(JSON.stringify(body), { status });

describe('prayer times', () => {
  it('come a month at a time, by day and without the zone name', async () => {
    const asked: string[] = [];
    const days = await fetchMonth(cairo, 2026, 12, async (url) => {
      asked.push(String(url));
      return new Response(JSON.stringify(month));
    });
    assert.equal(days.size, 31);
    assert.equal(days.get('2026-12-25')?.Fajr, '05:16');
    assert.match(asked[0] ?? '', /calendarByCity\/2026\/12\?city=Cairo&country=Egypt&method=5&timezonestring=Africa%2FCairo/);
  });

  it('tell an unknown place from a service that is down', async () => {
    await assert.rejects(fetchMonth(cairo, 2026, 12, answering({}, 400)), UnknownPlaceError);
    await assert.rejects(fetchMonth(cairo, 2026, 12, answering({ data: 'Geocoding is temporarily unavailable.' }, 503)), UnknownPlaceError);
    await assert.rejects(fetchMonth(cairo, 2026, 12, answering({}, 503)), /answered 503/);
    await assert.rejects(fetchMonth(cairo, 2026, 12, answering({ data: [] })));
  });

  it('use the date where the place is, not where the server is', async () => {
    const lateEvening = new Date('2026-12-24T22:30:00Z'); // already the 25th in Cairo
    assert.deepEqual(localClock('Africa/Cairo', lateEvening), { day: '2026-12-25', minute: 30 });
    assert.deepEqual(localClock('America/New_York', lateEvening), { day: '2026-12-24', minute: 17 * 60 + 30 });
    assert.equal((await fetchToday(cairo, lateEvening, answering(month))).Isha, '18:25');
  });
});
