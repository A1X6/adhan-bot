import assert from 'node:assert/strict';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { sql } from 'drizzle-orm';
import { createDb } from '@adhan/db';
import type { Db } from '@adhan/db';
import { applyMigrations } from '@adhan/db/migrate';
import { guilds, userConfigs } from '@adhan/db/schema';
import { DEFAULT_ADHAN_URLS } from '@adhan/shared';
import { createCalendarStore } from '../prayer-calendar';
import { createSentLedger } from '../sent-ledger';
import { SettingsStore } from '../settings-store';

// Runs only with a throwaway Postgres: ADHAN_TEST_DATABASE_URL=postgres://...
const url = process.env.ADHAN_TEST_DATABASE_URL;
const migrations = join(import.meta.dirname, '..', '..', '..', 'db', 'drizzle');
const cairo = { city: 'Cairo', country: 'Egypt', timezone: 'Africa/Cairo', method: 5 };
const id = (last: number) => String(100_000_000_000_000_000n + BigInt(last));

describe('the database', { skip: url === undefined }, () => {
  let db: Db;
  before(async () => {
    await applyMigrations(url!, migrations);
    await applyMigrations(url!, migrations); // a second start changes nothing
    db = createDb(url!);
    await db.execute(sql`truncate guilds, user_configs, users, prayer_days, sent_prayers`);
  });
  after(() => db.close());

  it('holds no email address', async () => {
    const columns = await db.execute(sql`select column_name from information_schema.columns where table_schema = 'public'`);
    assert.equal(columns.some((column) => String(column.column_name).includes('email')), false);
  });

  it('gives back saved settings, and sees what the dashboard changed', async () => {
    const store = new SettingsStore(db, () => undefined);
    await store.writePresence([{ id: id(1), name: 'Mine', icon: null }], true);
    await store.saveServer(id(1), cairo);
    assert.deepEqual(store.server(id(1)), { ...cairo, serverId: id(1), alertChannelId: null, recordings: DEFAULT_ADHAN_URLS });
    assert.equal(await store.refresh(), false);

    await db.update(guilds).set({ alertChannelId: id(9), adhanUrls: { Fajr: 'http://inside:5432/' } });
    assert.equal(await store.refresh(), true);
    assert.equal(store.server(id(1))?.alertChannelId, id(9));
    assert.equal(store.server(id(1))?.recordings.Fajr, DEFAULT_ADHAN_URLS.Fajr);

    await store.removeServer(id(1));
    assert.equal(store.server(id(1)), undefined);
  });

  it('leaves out a server that is not set up, and a person who paused', async () => {
    const store = new SettingsStore(db, () => undefined);
    await db.insert(guilds).values({ guildId: id(2), city: 'Cairo', botPresent: true });
    await db.insert(userConfigs).values([{ discordId: id(3), ...cairo }, { discordId: id(4), ...cairo, enabled: false }]);
    await store.refresh();
    assert.deepEqual(store.servers(), []);
    assert.deepEqual(store.people().map((person) => person.personId), [id(3)]);
    await store.savePerson(id(3), { enabled: false });
    assert.deepEqual(store.people(), []);
    assert.equal(store.person(id(3))?.city, 'Cairo');
  });

  it('keeps the settings of a server the bot left, but does not use them until it is back', async () => {
    const store = new SettingsStore(db, () => undefined);
    const server = (last: number) => ({ id: id(last), name: `Server ${last}`, icon: null });
    await store.writePresence([server(5), server(6)], true);
    await store.saveServer(id(5), cairo);
    await store.writePresence([server(6)], true);
    assert.equal(store.server(id(5)), undefined);
    await store.writePresence([server(5)], false);
    assert.equal(store.server(id(5))?.city, 'Cairo');
  });

  it('lets only one of two bots send a prayer', async () => {
    const targets = Array.from({ length: 2_000 }, (_, index) => `server:${id(index)}`);
    const [first, second] = await Promise.all([createSentLedger(db), createSentLedger(db)].map((ledger) => ledger.claim(targets, '2026-12-25', 'Fajr')));
    assert.equal((first?.size ?? 0) + (second?.size ?? 0), 2_000);
    const ledger = createSentLedger(db);
    assert.equal((await ledger.claim(targets, '2026-12-26', 'Fajr')).size, 2_000);
    await ledger.removeBefore('2026-12-26');
    assert.equal((await ledger.claim(targets, '2026-12-26', 'Fajr')).size, 0);
  });

  it('keeps prayer times', async () => {
    const store = createCalendarStore(db);
    const times = { Fajr: '05:16', Dhuhr: '11:55', Asr: '14:43', Maghrib: '17:02', Isha: '18:25' };
    const rows = ['2026-12-24', '2026-12-25'].map((day) => ({ place: 'cairo', day, times }));
    await store.save(rows);
    await store.save(rows);
    assert.deepEqual(await store.read(['cairo'], '2026-12-25'), [rows[1]]);
    await store.removeBefore('2026-12-26');
    assert.deepEqual(await store.read(['cairo'], '2026-12-01'), []);
  });
});
