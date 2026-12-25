import { EmbedBuilder } from 'discord.js';
import type { APIEmbedField } from 'discord.js';
import { ADHAN_OPTIONS, ARABIC_NAMES, CALCULATION_METHODS } from '@adhan/shared';
import { listTimes } from '@adhan/shared/prayer-times';
import type { PrayerTimes } from '@adhan/shared/prayer-times';
import type { Place } from '@adhan/shared/settings';

const COLORS = { success: 0x10b981, info: 0x1b7a4e, warning: 0xf59e0b, error: 0xef4444 };

export function embed(color: keyof typeof COLORS, title: string, description?: string): EmbedBuilder {
  const built = new EmbedBuilder().setColor(COLORS[color]).setTitle(title).setFooter({ text: 'Adhan Bot' }).setTimestamp();
  return description === undefined ? built : built.setDescription(description);
}

export const problem = (title: string, description: string) => embed('error', `❌  ${title}`, description);
export const warning = (title: string, description: string) => embed('warning', `⚠️  ${title}`, description);

export const notSetUp = () =>
  problem('Server Not Configured', 'This server has not been set up yet.\n\nUse `/adhan-setup` to configure your city, country, and timezone.');

export function reciterOf(recording: string): string {
  return ADHAN_OPTIONS.find((option) => option.value === recording)?.label ?? 'Unknown';
}

export function timesText(times: PrayerTimes): string {
  return listTimes(times)
    .map(({ name, time }) => `**${name}** ${ARABIC_NAMES[name]}  ·  \`${time}\``)
    .join('\n');
}

export function placeFields({ city, country, timezone, method }: Place): APIEmbedField[] {
  const label = CALCULATION_METHODS.find(({ value }) => value === method)?.label ?? String(method);
  return [
    { name: '🏙️  City', value: city, inline: true },
    { name: '🌍  Country', value: country, inline: true },
    { name: '🕐  Timezone', value: `\`${timezone}\``, inline: true },
    { name: '📐  Method', value: label, inline: true },
  ];
}

export const todayField = (times: PrayerTimes): APIEmbedField => ({ name: "📅  Today's Prayer Times", value: timesText(times) });

export function help(siteUrl: string): EmbedBuilder {
  const list = (lines: string[]) => lines.join('\n');
  return embed(
    'info',
    '🕌  Adhan Bot — Commands',
    'Adhan Bot plays the call to prayer in voice channels and sends alerts to text channels at the correct prayer times for your location.\n\n' +
      `You can configure everything with the commands below **or** on the **[Web Dashboard](${siteUrl})**. Both stay in sync.`,
  ).addFields(
    {
      name: '⚙️  Server Configuration (people who manage the server)',
      value: list([
        '`/adhan-setup` — Configure city, country, timezone, and calculation method',
        '`/adhan-alert` — Set a text channel for prayer alerts',
        '`/adhan-audio` — Choose the reciter for a prayer',
        '`/adhan-run` — Play the Adhan in your voice channel (test)',
        '`/adhan-reload` — Read changes from the dashboard right now',
      ]),
    },
    { name: '📅  For Everyone', value: list(["`/adhan-times` — Today's prayer times", '`/adhan-config` — The settings of this server']) },
    {
      name: '📬  Personal DM Notifications',
      value: list([
        '`/adhan-dm setup` — Get prayer alerts sent to your DMs',
        '`/adhan-dm disable` — Pause your DM notifications',
        '`/adhan-dm status` — View your personal settings',
      ]),
    },
    {
      name: '📖  Quick Start',
      value: list([
        '**Server:** `/adhan-setup city:Cairo country:Egypt timezone:Africa/Cairo`',
        '**Personal DMs:** `/adhan-dm setup city:Cairo country:Egypt timezone:Africa/Cairo`',
      ]),
    },
    { name: '🔄  Sync', value: 'Commands take effect immediately. Changes on the dashboard reach the bot within a minute.' },
  );
}
