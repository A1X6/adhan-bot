import { PRAYERS } from '@adhan/shared';
import type { PrayerName } from '@adhan/shared';
import { localClock } from '@adhan/shared/prayer-times';
import type { PrayerTimes } from '@adhan/shared/prayer-times';
import type { Log } from '@adhan/shared/log';
import type { AdhanAudio } from './adhan-audio';
import { inBatches } from './batches';
import type { Delivery } from './delivery';
import type { PrayerCalendar } from './prayer-calendar';
import { placeKey } from './prayer-calendar';
import { prayerMessage } from './prayer-message';
import type { Readings } from './reading';
import type { SentLedger } from './sent-ledger';
import type { PersonSettings, ServerSettings, SettingsStore } from './settings-store';

/** A prayer still goes out this many minutes late, for example when the bot was restarting at that moment. */
const LATE_MINUTES = 3;
/** Readings are fetched this long before their prayer. */
const READING_AHEAD_MINUTES = 30;
const MESSAGES_AT_ONCE = 10;
const LEDGER_DAYS = 7;
const DAY_MS = 86_400_000;

const minuteOf = (time: string): number => {
  const [hours = 0, minutes = 0] = time.split(':').map(Number);
  return hours * 60 + minutes;
};

/** The prayers whose time came between `from` minutes ago and now. */
export function prayersBetween(times: PrayerTimes, minute: number, earliest: number, latest: number): PrayerName[] {
  return PRAYERS.filter((prayer) => {
    const age = minute - minuteOf(times[prayer]);
    return age >= earliest && age <= latest;
  });
}

interface Group {
  servers: ServerSettings[];
  people: PersonSettings[];
}

export interface SchedulerParts {
  settings: Pick<SettingsStore, 'servers' | 'people'>;
  calendar: Pick<PrayerCalendar, 'prepare' | 'times' | 'cleanUp'>;
  readings: Pick<Readings, 'get'>;
  ledger: SentLedger;
  delivery: Delivery;
  audio: Pick<AdhanAudio, 'playInServers'>;
  log: Log;
}

/** Looks once a minute which prayers are due, everywhere in the world. Nothing is planned ahead that could go stale. */
export class Scheduler {
  #cleanedOn = '';

  constructor(private readonly parts: SchedulerParts) {}

  async tick(now: Date): Promise<void> {
    const { calendar, readings, settings } = this.parts;
    const groups = this.#groups();
    await calendar.prepare([...settings.servers(), ...settings.people()], now);

    const due: Promise<void>[] = [];
    for (const group of groups.values()) {
      const place = group.servers[0] ?? group.people[0];
      if (!place) continue;
      const { day, minute } = localClock(place.timezone, now);
      const times = calendar.times(place, day);
      if (!times) continue;
      for (const prayer of prayersBetween(times, minute, -READING_AHEAD_MINUTES, -1)) void readings.get(day, prayer);
      for (const prayer of prayersBetween(times, minute, 0, LATE_MINUTES)) due.push(this.#send(group, day, prayer));
    }
    await Promise.all(due);
    await this.#cleanUp(now);
  }

  #groups(): Map<string, Group> {
    const groups = new Map<string, Group>();
    const groupOf = (key: string) => {
      const group = groups.get(key) ?? { servers: [], people: [] };
      groups.set(key, group);
      return group;
    };
    for (const server of this.parts.settings.servers()) groupOf(placeKey(server)).servers.push(server);
    for (const person of this.parts.settings.people()) groupOf(placeKey(person)).people.push(person);
    return groups;
  }

  async #send(group: Group, day: string, prayer: PrayerName): Promise<void> {
    const { audio, delivery, ledger, log, readings } = this.parts;
    const all = [...group.servers.map((server) => `server:${server.serverId}`), ...group.people.map((person) => `person:${person.personId}`)];
    const mine = await ledger.claim(all, day, prayer);
    if (mine.size === 0) return;
    const servers = group.servers.filter((server) => mine.has(`server:${server.serverId}`));
    const people = group.people.filter((person) => mine.has(`person:${person.personId}`));
    log('info', 'prayer.started', { prayer, day, servers: servers.length, people: people.length });

    const playing = audio.playInServers(servers.map(({ serverId, recordings }) => ({ serverId, recording: recordings[prayer] })));
    // The voice part takes minutes. It goes on by itself, so the next minute's look is never late.
    playing.catch((error: unknown) => log('error', 'voice.failed', { prayer, error: String(error) }));

    const reading = await readings.get(day, prayer);
    await Promise.all([
      inBatches(servers, MESSAGES_AT_ONCE, (server) => delivery.toServer(server, prayerMessage(prayer, server, reading))),
      inBatches(people, MESSAGES_AT_ONCE, (person) => delivery.toPerson(person, prayerMessage(prayer, person, reading))),
    ]);
    log('info', 'prayer.sent', { prayer, day, servers: servers.length, people: people.length });
  }

  async #cleanUp(now: Date): Promise<void> {
    const today = now.toISOString().slice(0, 10);
    if (this.#cleanedOn === today) return;
    this.#cleanedOn = today;
    await this.parts.ledger.removeBefore(new Date(now.getTime() - LEDGER_DAYS * DAY_MS).toISOString().slice(0, 10));
    await this.parts.calendar.cleanUp(now);
  }
}
