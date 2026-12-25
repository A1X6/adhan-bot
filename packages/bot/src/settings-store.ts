import { count, eq, max, notInArray, sql } from 'drizzle-orm';
import type { Db } from '@adhan/db';
import { guilds, userConfigs } from '@adhan/db/schema';
import { discordIdSchema, placeSchema, readRecordings } from '@adhan/shared/settings';
import type { Place, Recordings } from '@adhan/shared/settings';
import type { Log } from '@adhan/shared/log';

export interface ServerSettings extends Place {
  serverId: string;
  alertChannelId: string | null;
  recordings: Recordings;
}

export interface PersonSettings extends Place {
  personId: string;
  enabled: boolean;
}

export interface PresentServer {
  id: string;
  name: string;
  icon: string | null;
}

export type ServerPatch = Partial<Place & { alertChannelId: string | null; recordings: Recordings }>;

type ServerRow = typeof guilds.$inferSelect;
type PersonRow = typeof userConfigs.$inferSelect;

function toServer(row: ServerRow): ServerSettings | null {
  if (!row.botPresent) return null;
  const place = placeSchema.safeParse({ ...row, method: row.method ?? 5 });
  if (!place.success) return null;
  return {
    ...place.data,
    serverId: row.guildId,
    alertChannelId: discordIdSchema.safeParse(row.alertChannelId).data ?? null,
    recordings: readRecordings(row.adhanUrls),
  };
}

function toPerson(row: PersonRow): PersonSettings | null {
  const place = placeSchema.safeParse({ ...row, method: row.method ?? 5 });
  return place.success ? { ...place.data, personId: row.discordId, enabled: row.enabled ?? true } : null;
}

function byId<Settings>(rows: (Settings | null)[], id: (settings: Settings) => string): Map<string, Settings> {
  return new Map(rows.flatMap((settings) => (settings === null ? [] : [[id(settings), settings] as const])));
}

/** Everyone's settings in memory. The dashboard writes to the same tables, so `refresh` looks for its changes. */
export class SettingsStore {
  #servers = new Map<string, ServerSettings>();
  #people = new Map<string, PersonSettings>();
  #seen = '';

  constructor(
    private readonly db: Db,
    private readonly log: Log,
  ) {}

  servers(): ServerSettings[] {
    return [...this.#servers.values()];
  }

  /** Only the people who want messages now. */
  people(): PersonSettings[] {
    return [...this.#people.values()].filter((person) => person.enabled);
  }

  server(id: string): ServerSettings | undefined {
    return this.#servers.get(id);
  }

  person(id: string): PersonSettings | undefined {
    return this.#people.get(id);
  }

  /** Reads everything again only when a row was added, changed or removed. Answers whether it did. */
  async refresh(): Promise<boolean> {
    const [servers, people] = await Promise.all([
      this.db.select({ rows: count(), last: max(guilds.updatedAt) }).from(guilds),
      this.db.select({ rows: count(), last: max(userConfigs.updatedAt) }).from(userConfigs),
    ]);
    const seen = JSON.stringify([servers, people]);
    if (seen === this.#seen) return false;

    const [serverRows, personRows] = await Promise.all([this.db.select().from(guilds), this.db.select().from(userConfigs)]);
    this.#servers = byId(serverRows.map(toServer), (server) => server.serverId);
    this.#people = byId(personRows.map(toPerson), (person) => person.personId);
    this.#seen = seen;
    this.log('info', 'settings.loaded', { servers: this.#servers.size, people: this.people().length });
    return true;
  }

  async saveServer(serverId: string, { recordings, ...patch }: ServerPatch): Promise<void> {
    const values = { ...patch, ...(recordings && { adhanUrls: recordings }), botPresent: true, updatedAt: new Date() };
    await this.db.insert(guilds).values({ guildId: serverId, ...values }).onConflictDoUpdate({ target: guilds.guildId, set: values });
    await this.refresh();
  }

  /** Writes down which servers the bot is in. Settings of a server it left while it was off are kept, but unused. */
  async writePresence(present: PresentServer[], isEveryServer: boolean): Promise<void> {
    if (present.length > 0) {
      await this.db
        .insert(guilds)
        .values(present.map(({ id, name, icon }) => ({ guildId: id, guildName: name, guildIcon: icon, botPresent: true })))
        .onConflictDoUpdate({
          target: guilds.guildId,
          set: { guildName: sql`excluded.guild_name`, guildIcon: sql`excluded.guild_icon`, botPresent: true, updatedAt: sql`${guilds.updatedAt}` },
        });
    }
    if (isEveryServer && present.length > 0) {
      await this.db.update(guilds).set({ botPresent: false, updatedAt: sql`${guilds.updatedAt}` }).where(notInArray(guilds.guildId, present.map(({ id }) => id)));
    }
    this.#seen = ''; // the date of the last change stays the person's own, so ask for a fresh read
    await this.refresh();
  }

  async removeServer(serverId: string): Promise<void> {
    await this.db.delete(guilds).where(eq(guilds.guildId, serverId));
    await this.refresh();
  }

  async savePerson(personId: string, patch: Partial<Place & { enabled: boolean }>): Promise<void> {
    const values = { ...patch, updatedAt: new Date() };
    await this.db
      .insert(userConfigs)
      .values({ discordId: personId, ...values })
      .onConflictDoUpdate({ target: userConfigs.discordId, set: values });
    await this.refresh();
  }
}
