import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { PrayerTimes } from '@adhan/shared/prayer-times';
import { PrayerCalendar } from '../prayer-calendar';
import type { CalendarStore } from '../prayer-calendar';

const cairo = { city: 'Cairo', country: 'Egypt', timezone: 'Africa/Cairo', method: 5 };
const times: PrayerTimes = { Fajr: '05:16', Dhuhr: '11:55', Asr: '14:43', Maghrib: '17:02', Isha: '18:25' };
const now = new Date('2026-12-29T10:00:00Z');

function memoryStore(): CalendarStore & { rows: Map<string, PrayerTimes> } {
  const rows = new Map<string, PrayerTimes>();
  return {
    rows,
    async read(places, fromDay) {
      return [...rows].flatMap(([key, saved]) => {
        const [place = '', day = ''] = key.split(' @ ');
        return places.includes(place) && day >= fromDay ? [{ place, day, times: saved }] : [];
      });
    },
    async save(list) {
      for (const row of list) rows.set(`${row.place} @ ${row.day}`, row.times);
    },
    async removeBefore(day) {
      for (const key of rows.keys()) if ((key.split(' @ ')[1] ?? '') < day) rows.delete(key);
    },
  };
}

const wholeMonth = async (_place: unknown, year: number, month: number) =>
  new Map(Array.from({ length: 31 }, (_, index) => [`${year}-${String(month).padStart(2, '0')}-${String(index + 1).padStart(2, '0')}`, times]));

describe('the prayer calendar', () => {
  it('knows the next five days, also over the new year, and asks for each month once', async () => {
    const months: string[] = [];
    const calendar = new PrayerCalendar(memoryStore(), () => undefined, async (place, year, month) => {
      months.push(`${year}-${month}`);
      return wholeMonth(place, year, month);
    });
    await calendar.prepare([cairo, { ...cairo, city: 'CAIRO ' }], now);
    await calendar.prepare([cairo], now);
    assert.deepEqual(months, ['2026-12', '2027-1']);
    assert.equal(calendar.times(cairo, '2027-01-02')?.Fajr, '05:16');
  });

  it('keeps working for days when the service is down, also after a restart', async () => {
    const store = memoryStore();
    await new PrayerCalendar(store, () => undefined, wholeMonth).prepare([cairo], now);
    const failures: string[] = [];
    const restarted = new PrayerCalendar(store, (_level, event) => void failures.push(event), () => Promise.reject(new Error('down')));
    await restarted.prepare([cairo], new Date('2026-12-30T10:00:00Z'));
    assert.equal(restarted.times(cairo, '2026-12-30')?.Isha, '18:25');
    assert.deepEqual(failures, []);
  });

  it('tries a failed place again after a while, without harming the others', async () => {
    let isDown = true;
    let tries = 0;
    const calendar = new PrayerCalendar(memoryStore(), () => undefined, async (place, year, month) => {
      if (place.city === 'Riyadh') tries++;
      if (place.city === 'Riyadh' && isDown) throw new Error('down');
      return wholeMonth(place, year, month);
    });
    const riyadh = { ...cairo, city: 'Riyadh', timezone: 'Asia/Riyadh' };
    await calendar.prepare([riyadh, cairo], now);
    assert.equal(calendar.times(riyadh, '2026-12-29'), undefined);
    assert.ok(calendar.times(cairo, '2026-12-29'));
    isDown = false;
    await calendar.prepare([riyadh, cairo], new Date(now.getTime() + 60_000));
    assert.equal(tries, 1);
    await calendar.prepare([riyadh, cairo], new Date(now.getTime() + 180_000));
    assert.ok(calendar.times(riyadh, '2026-12-29'));
  });
});
