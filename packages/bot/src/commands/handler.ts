import { GuildMember, MessageFlags } from 'discord.js';
import type { ChatInputCommandInteraction, EmbedBuilder } from 'discord.js';
import { ARABIC_NAMES, PRAYERS } from '@adhan/shared';
import type { PrayerName } from '@adhan/shared';
import { fetchToday, UnknownPlaceError } from '@adhan/shared/prayer-times';
import type { PrayerTimes } from '@adhan/shared/prayer-times';
import { placeSchema, readRecordings } from '@adhan/shared/settings';
import type { Place } from '@adhan/shared/settings';
import type { AdhanAudio } from '../adhan-audio';
import type { SettingsStore } from '../settings-store';
import { embed, help, notSetUp, placeFields, problem, reciterOf, timesText, todayField, warning } from './embeds';

export interface CommandParts {
  settings: SettingsStore;
  audio: Pick<AdhanAudio, 'playTogether'>;
  siteUrl: string;
  today?: typeof fetchToday;
}

type PlaceAnswer = { place: Place; times: PrayerTimes } | { refusal: EmbedBuilder };
type Handler = (interaction: ChatInputCommandInteraction, parts: CommandParts) => Promise<unknown>;

const privately = { flags: MessageFlags.Ephemeral } as const;

/** The place someone typed, checked, with today's times there. */
async function readPlace({ options }: ChatInputCommandInteraction, today: typeof fetchToday = fetchToday): Promise<PlaceAnswer> {
  const parsed = placeSchema.safeParse({
    city: options.getString('city'),
    country: options.getString('country'),
    timezone: options.getString('timezone'),
    method: options.getInteger('method') ?? 5,
  });
  if (!parsed.success) {
    const isTimezone = parsed.error.issues.some((issue) => issue.path[0] === 'timezone');
    return {
      refusal: isTimezone
        ? problem('Unknown Timezone', 'Use a timezone such as `Africa/Cairo` or `Asia/Riyadh`.')
        : problem('Invalid Location', 'Please check the city and country and try again.'),
    };
  }
  const place = parsed.data;
  try {
    return { place, times: await today(place) };
  } catch (error) {
    if (!(error instanceof UnknownPlaceError)) {
      return { refusal: warning('Temporarily Unavailable', 'The prayer time service did not answer. Please try again in a moment.') };
    }
    return {
      refusal: problem('Invalid Location', `No prayer times were found for **${place.city}, ${place.country}**.\n\nPlease check the spelling and try again.`),
    };
  }
}

function prayerOption({ options }: ChatInputCommandInteraction): PrayerName {
  const chosen = options.getString('prayer');
  return PRAYERS.find((prayer) => prayer === chosen) ?? 'Fajr';
}

const setup: Handler = async (interaction, { settings, today }) => {
  await interaction.deferReply();
  const answer = await readPlace(interaction, today);
  if ('refusal' in answer) return interaction.editReply({ embeds: [answer.refusal] });
  await settings.saveServer(interaction.guildId!, answer.place);
  const done = embed('success', '✅  Server Configured Successfully', 'Prayer times are now active for this server.')
    .addFields(...placeFields(answer.place), todayField(answer.times))
    .setFooter({ text: 'Tip: Use /adhan-alert to send prayer alerts to a text channel' });
  return interaction.editReply({ embeds: [done] });
};

const alert: Handler = async (interaction, { settings }) => {
  if (!settings.server(interaction.guildId!)) return interaction.reply({ embeds: [notSetUp()], ...privately });
  const channel = interaction.options.getChannel('channel');
  await settings.saveServer(interaction.guildId!, { alertChannelId: channel?.id ?? null });
  const answer = channel
    ? embed('success', '🔔  Alert Channel Enabled', `Prayer time alerts will be sent to <#${channel.id}>.\n\nAt each prayer time, the bot posts the prayer name and a Quran reading.`)
    : embed('warning', '🔕  Text Alerts Disabled', 'Prayer time text alerts have been turned off.\n\nThe bot will still join voice channels to play the Adhan.').setFooter({
        text: 'Use /adhan-alert #channel to re-enable',
      });
  return interaction.reply({ embeds: [answer] });
};

const times: Handler = async (interaction, { settings, today = fetchToday }) => {
  const server = settings.server(interaction.guildId!);
  if (!server) return interaction.reply({ embeds: [notSetUp()], ...privately });
  await interaction.deferReply();
  const found = await today(server).catch(() => null);
  if (!found) {
    return interaction.editReply({ embeds: [warning('Temporarily Unavailable', 'The prayer time service did not answer. Please try again in a moment.')] });
  }
  const now = new Date().toLocaleTimeString('en-GB', { timeZone: server.timezone, hour: '2-digit', minute: '2-digit' });
  const answer = embed('info', `🕌  Prayer Times — ${server.city}, ${server.country}`, timesText(found)).addFields({
    name: '🕐  Current Time',
    value: `\`${now}\``,
  });
  return interaction.editReply({ embeds: [answer] });
};

const audio: Handler = async (interaction, { settings }) => {
  const server = settings.server(interaction.guildId!);
  if (!server) return interaction.reply({ embeds: [notSetUp()], ...privately });
  const prayer = prayerOption(interaction);
  const recordings = readRecordings({ ...server.recordings, [prayer]: interaction.options.getString('reciter') });
  await settings.saveServer(server.serverId, { recordings });
  const answer = embed('success', `🔊  ${prayer} Audio Updated`, `The **${prayer}** (${ARABIC_NAMES[prayer]}) Adhan has been changed.`)
    .addFields({ name: 'Reciter', value: reciterOf(recordings[prayer]) })
    .setFooter({ text: 'Use /adhan-run to test  ·  Adhan Bot' });
  return interaction.reply({ embeds: [answer] });
};

const config: Handler = (interaction, { settings }) => {
  const server = settings.server(interaction.guildId!);
  if (!server) return interaction.reply({ embeds: [notSetUp()], ...privately });
  const reciters = PRAYERS.map((prayer) => `**${prayer}** ${ARABIC_NAMES[prayer]}  ·  ${reciterOf(server.recordings[prayer])}`).join('\n');
  const answer = embed('info', '⚙️  Server Configuration').addFields(
    ...placeFields(server),
    { name: '🔔  Alert Channel', value: server.alertChannelId ? `<#${server.alertChannelId}>` : '`Disabled`', inline: true },
    { name: '🔊  Adhan Audio', value: reciters },
  );
  return interaction.reply({ embeds: [answer] });
};

const run: Handler = async (interaction, { audio: player, settings }) => {
  const channel = interaction.member instanceof GuildMember ? interaction.member.voice.channel : null;
  if (!channel) {
    return interaction.reply({ embeds: [warning('Not in a Voice Channel', 'Join a voice channel and try again.')], ...privately });
  }
  const prayer = prayerOption(interaction);
  const recording = readRecordings(settings.server(interaction.guildId!)?.recordings)[prayer];
  await interaction.reply({
    embeds: [embed('info', `🎵  Playing ${prayer} Adhan — ${ARABIC_NAMES[prayer]}`, `Playing in **${channel.name}**...\nReciter: **${reciterOf(recording)}**`)],
  });
  const played = await player.playTogether(recording, [channel]);
  return interaction.editReply({
    embeds: [
      played === 1
        ? embed('success', `✅  ${prayer} Adhan Complete`, `Finished playing in **${channel.name}**.`)
        : problem('Playback Failed', `Could not play the Adhan in **${channel.name}**. The bot may already be playing here, or it may not have the right to join and speak.`),
    ],
  });
};

const reload: Handler = async (interaction, { settings }) => {
  await interaction.deferReply(privately);
  const changed = await settings.refresh();
  const answer = changed
    ? embed('success', '🔄  Settings Reloaded', 'The changes from the dashboard are active now.')
    : embed('info', '✅  Already Up to Date', 'The bot already has the latest settings.');
  return interaction.editReply({ embeds: [answer] });
};

const dmSetup: Handler = async (interaction, { settings, today }) => {
  await interaction.deferReply(privately);
  const answer = await readPlace(interaction, today);
  if ('refusal' in answer) return interaction.editReply({ embeds: [answer.refusal] });
  await settings.savePerson(interaction.user.id, { ...answer.place, enabled: true });
  const done = embed('success', '✅  Personal DM Notifications Enabled', 'You will receive prayer time alerts via DM with daily Quran readings.')
    .addFields(...placeFields(answer.place), todayField(answer.times))
    .setFooter({ text: 'DMs will start at the next prayer time  ·  Use /adhan-dm disable to pause' });
  return interaction.editReply({ embeds: [done] });
};

const dmDisable: Handler = async (interaction, { settings }) => {
  if (!settings.person(interaction.user.id)) {
    return interaction.reply({ embeds: [problem('Not Configured', "You don't have personal DM notifications set up.\n\nUse `/adhan-dm setup` to get started.")], ...privately });
  }
  await settings.savePerson(interaction.user.id, { enabled: false });
  const answer = embed('warning', '🔕  DM Notifications Paused', 'Your settings are saved. Use `/adhan-dm setup` to turn them on again.');
  return interaction.reply({ embeds: [answer], ...privately });
};

const dmStatus: Handler = (interaction, { settings }) => {
  const person = settings.person(interaction.user.id);
  const answer = person
    ? embed(person.enabled ? 'info' : 'warning', person.enabled ? '📬  Personal DM Notifications — Active' : '🔕  Personal DM Notifications — Paused').addFields(...placeFields(person))
    : warning('Not Configured', "You don't have personal DM notifications set up yet.\n\n**Get started:**\n`/adhan-dm setup city:Cairo country:Egypt timezone:Africa/Cairo`");
  return interaction.reply({ embeds: [answer], ...privately });
};

const handlers = new Map<string, Handler>([
  ['adhan-setup', setup],
  ['adhan-alert', alert],
  ['adhan-audio', audio],
  ['adhan-run', run],
  ['adhan-reload', reload],
  ['adhan-times', times],
  ['adhan-config', config],
  ['adhan-dm setup', dmSetup],
  ['adhan-dm disable', dmDisable],
  ['adhan-dm status', dmStatus],
  ['adhan-help', (interaction, { siteUrl }) => interaction.reply({ embeds: [help(siteUrl)], ...privately })],
]);

export async function handleCommand(interaction: ChatInputCommandInteraction, parts: CommandParts): Promise<void> {
  const sub = interaction.options.getSubcommand(false);
  await handlers.get(sub ? `${interaction.commandName} ${sub}` : interaction.commandName)?.(interaction, parts);
}
