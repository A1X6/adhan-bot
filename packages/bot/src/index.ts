import { join } from 'node:path';
import { Client, Events, GatewayIntentBits, MessageFlags } from 'discord.js';
import type { Guild } from 'discord.js';
import { createDb } from '@adhan/db';
import { applyMigrations } from '@adhan/db/migrate';
import { createLogger, errorText } from '@adhan/shared/log';
import { AdhanAudio } from './adhan-audio';
import { handleCommand } from './commands/handler';
import { commands } from './commands/definitions';
import { createDelivery } from './delivery';
import { readEnvironment } from './env';
import { startHealthServer } from './health';
import { createCalendarStore, PrayerCalendar } from './prayer-calendar';
import { Readings } from './reading';
import { Scheduler } from './scheduler';
import { createSentLedger } from './sent-ledger';
import { SettingsStore } from './settings-store';

const MINUTE_MS = 60_000;
const REFRESH_MS = 30_000;
const STALE_AFTER_MS = 3 * MINUTE_MS;
/** Discord allows about 1,000 starts a day and resets the token after that, so a failing bot waits before it ends. */
const WAIT_BEFORE_END_MS = 5 * MINUTE_MS;

const log = createLogger({ endpoint: process.env.OTEL_EXPORTER_OTLP_ENDPOINT || undefined, serviceName: 'adhan-bot' });
const root = process.env.ADHAN_ROOT ?? join(import.meta.dirname, '..');

const presence = ({ id, name, icon }: Guild) => ({ id, name, icon });

function endLater(event: string, error: unknown): void {
  log('error', event, { error: errorText(error) });
  setTimeout(() => process.exit(1), WAIT_BEFORE_END_MS);
}

process.on('unhandledRejection', (reason) => log('error', 'bot.unhandled', { error: errorText(reason) }));
process.on('uncaughtException', (error) => endLater('bot.crashed', error));

async function start(): Promise<void> {
  const environment = readEnvironment(process.env);
  await applyMigrations(environment.DATABASE_URL, process.env.MIGRATIONS_FOLDER ?? join(root, '..', 'db', 'drizzle'));

  const db = createDb(environment.DATABASE_URL);
  const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildVoiceStates] });
  const settings = new SettingsStore(db, log);
  const audio = new AdhanAudio(client, join(root, 'audio'), log);
  const scheduler = new Scheduler({
    settings,
    calendar: new PrayerCalendar(createCalendarStore(db), log),
    readings: new Readings(log),
    ledger: createSentLedger(db),
    delivery: createDelivery(client, log),
    audio,
    log,
  });

  let lastTick = 0;
  const tick = async () => {
    try {
      await scheduler.tick(new Date());
      lastTick = Date.now();
    } catch (error) {
      log('error', 'bot.tick_failed', { error: errorText(error) });
    }
  };
  const tickEveryMinute = () => {
    setTimeout(() => {
      tickEveryMinute();
      void tick();
    }, MINUTE_MS - (Date.now() % MINUTE_MS) + 500);
  };

  client.once(Events.ClientReady, async (ready) => {
    try {
      await ready.application.commands.set(commands);
      await settings.writePresence(ready.guilds.cache.map(presence), true);
      log('info', 'bot.started', { servers: ready.guilds.cache.size, setUp: settings.servers().length, people: settings.people().length });
      setInterval(() => {
        settings.refresh().catch((error: unknown) => log('error', 'settings.not_read', { error: errorText(error) }));
      }, REFRESH_MS);
      tickEveryMinute();
      await tick();
    } catch (error) {
      endLater('bot.start_failed', error);
    }
  });

  client.on(Events.InteractionCreate, async (interaction) => {
    if (!interaction.isChatInputCommand()) return;
    try {
      await handleCommand(interaction, { settings, audio, siteUrl: environment.SITE_URL });
    } catch (error) {
      log('error', 'command.failed', { command: interaction.commandName, error: errorText(error) });
      const sorry = 'Something went wrong. Please try again.';
      const answer = interaction.deferred || interaction.replied ? interaction.editReply(sorry) : interaction.reply({ content: sorry, flags: MessageFlags.Ephemeral });
      await answer.catch(() => undefined);
    }
  });

  const writePresence = (guild: Guild) => {
    settings.writePresence([presence(guild)], false).catch((error: unknown) => log('error', 'settings.not_saved', { error: errorText(error) }));
  };
  client.on(Events.GuildCreate, (guild) => {
    log('info', 'server.added', { servers: client.guilds.cache.size });
    writePresence(guild);
  });
  client.on(Events.GuildUpdate, (before, guild) => {
    if (before.name !== guild.name || before.icon !== guild.icon) writePresence(guild);
  });
  client.on(Events.GuildDelete, (guild) => {
    log('info', 'server.removed', { servers: client.guilds.cache.size });
    settings.removeServer(guild.id).catch((error: unknown) => log('error', 'settings.not_removed', { error: errorText(error) }));
  });
  client.on(Events.Error, (error) => log('error', 'discord.error', { error: errorText(error) }));
  client.on(Events.ShardDisconnect, (event) => log('warn', 'discord.disconnected', { code: event.code }));
  client.on(Events.Invalidated, () => endLater('discord.session_ended', 'Discord ended the session'));

  const health = startHealthServer(environment.HEALTH_PORT, () => client.isReady() && Date.now() - lastTick < STALE_AFTER_MS);
  for (const signal of ['SIGTERM', 'SIGINT'] as const) {
    process.once(signal, async () => {
      log('info', 'bot.stopping', { signal });
      health.close();
      await client.destroy();
      await db.close();
      process.exit(0);
    });
  }

  await client.login(environment.DISCORD_BOT_TOKEN);
}

start().catch((error: unknown) => endLater('bot.start_failed', error));
