import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { PRAYERS } from '@adhan/shared';
import { prayerMessage, splitText } from '../prayer-message';
import { placeOfVerse, Readings, versesFor } from '../reading';

const cairo = { city: 'Cairo', country: 'Egypt', timezone: 'Africa/Cairo', method: 5 };
const answers: typeof fetch = async (input) => {
  const url = String(input);
  if (url.includes('tafsirs')) return new Response(JSON.stringify({ tafsir: { text: `<p>${'شرح. '.repeat(900)}</p>` } }));
  return new Response(JSON.stringify({ data: [{ text: 'نص', juz: 30 }, { text: 'Text' }] }));
};

describe('the readings', () => {
  for (const year of [2026, 2028]) {
    it(`read every verse exactly once in ${year}`, () => {
      let next = 1;
      const days = year % 4 === 0 ? 366 : 365;
      for (let index = 0; index < days; index++) {
        const day = new Date(Date.UTC(year, 0, 1 + index)).toISOString().slice(0, 10);
        for (const prayer of PRAYERS) {
          const { first, last } = versesFor(day, prayer);
          assert.equal(first, next);
          assert.ok(last >= first);
          next = last + 1;
        }
      }
      assert.equal(next, 6237);
    });
  }

  it('name a verse by its surah', () => {
    assert.deepEqual(placeOfVerse(1), { surah: 1, ayah: 1 });
    assert.deepEqual(placeOfVerse(262), { surah: 2, ayah: 255 });
    assert.deepEqual(placeOfVerse(6236), { surah: 114, ayah: 6 });
  });

  it('are fetched once for everyone, and a failure is tried again', async () => {
    let calls = 0;
    let isDown = true;
    const readings = new Readings(() => undefined, async (input, init) => {
      calls++;
      if (isDown) throw new Error('down');
      return answers(input, init);
    });
    assert.equal(await readings.get('2026-12-25', 'Fajr'), null);
    isDown = false;
    calls = 0;
    const [first, second] = await Promise.all([readings.get('2026-12-25', 'Fajr'), readings.get('2026-12-25', 'Fajr')]);
    assert.equal(first, second);
    assert.equal(calls, (first?.verses.length ?? 0) * 2);
  });

  it('still go out when only the explanation is missing', async () => {
    const readings = new Readings(() => undefined, async (input, init) => (String(input).includes('tafsirs') ? new Response('', { status: 500 }) : answers(input, init)));
    const reading = await readings.get('2026-12-25', 'Fajr');
    assert.equal(prayerMessage('Fajr', cairo, reading).length, 1);
  });

  it('fit into what Discord allows, with a long explanation in several messages', async () => {
    const message = prayerMessage('Fajr', cairo, await new Readings(() => undefined, answers).get('2026-12-25', 'Fajr'));
    assert.ok(message.length > 2);
    for (const embed of message) {
      assert.ok((embed.data.description?.length ?? 0) <= 4096);
      for (const field of embed.data.fields ?? []) assert.ok(field.value.length <= 1024);
    }
    assert.match(message.at(-1)?.data.footer?.text ?? '', /Verses/);
  });

  it('have a verse to show when the Quran services are down', () => {
    const [call, ...rest] = prayerMessage('Isha', cairo, null);
    assert.equal(rest.length, 0);
    assert.match(call?.data.fields?.[0]?.value ?? '', /4:103/);
  });

  it('lose no word when a text is split', () => {
    const text = Array.from({ length: 500 }, (_, index) => `word${index}${index % 9 === 8 ? '.' : ''}`).join(' ');
    const parts = splitText(text, 300);
    assert.ok(parts.every((part) => part.length <= 300));
    assert.equal(parts.join(' '), text);
  });
});
