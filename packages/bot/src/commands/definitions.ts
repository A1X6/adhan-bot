import { ChannelType, InteractionContextType, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import type { SlashCommandIntegerOption, SlashCommandStringOption } from 'discord.js';
import { ADHAN_OPTIONS, CALCULATION_METHODS, PRAYERS } from '@adhan/shared';

const city = (option: SlashCommandStringOption) =>
  option.setName('city').setDescription('City name (e.g., Cairo, Riyadh, Istanbul)').setRequired(true).setMaxLength(80);
const country = (option: SlashCommandStringOption) =>
  option.setName('country').setDescription('Country name (e.g., Egypt, Saudi Arabia, Turkey)').setRequired(true).setMaxLength(80);
const timezone = (option: SlashCommandStringOption) =>
  option.setName('timezone').setDescription('Timezone (e.g., Africa/Cairo, Asia/Riyadh)').setRequired(true).setMaxLength(60);
const method = (option: SlashCommandIntegerOption) =>
  option
    .setName('method')
    .setDescription('Calculation method (default: Egyptian General Authority)')
    .addChoices(...CALCULATION_METHODS.map(({ label, value }) => ({ name: label, value })));
const prayer = (option: SlashCommandStringOption) =>
  option.setName('prayer').addChoices(...PRAYERS.map((name) => ({ name, value: name })));

/** Only for people who manage the server. A server can loosen or tighten this in its own settings. */
const forManagers = (name: string, description: string) =>
  new SlashCommandBuilder()
    .setName(name)
    .setDescription(description)
    .setContexts(InteractionContextType.Guild)
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild);

const forEveryone = (name: string, description: string) =>
  new SlashCommandBuilder().setName(name).setDescription(description).setContexts(InteractionContextType.Guild);

export const commands = [
  forManagers('adhan-setup', 'Configure prayer times for this server')
    .addStringOption(city)
    .addStringOption(country)
    .addStringOption(timezone)
    .addIntegerOption(method),
  forManagers('adhan-alert', 'Set the text channel for prayer time alerts').addChannelOption((option) =>
    option
      .setName('channel')
      .setDescription('Text channel for alerts (leave empty to disable)')
      .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement),
  ),
  forManagers('adhan-audio', 'Choose the Adhan recording for a prayer')
    .addStringOption((option) => prayer(option).setDescription('Which prayer to change').setRequired(true))
    .addStringOption((option) =>
      option
        .setName('reciter')
        .setDescription('Whose Adhan to play')
        .setRequired(true)
        .addChoices(...ADHAN_OPTIONS.map(({ label, value }) => ({ name: label, value }))),
    ),
  forManagers('adhan-run', 'Test play the Adhan in your current voice channel').addStringOption((option) =>
    prayer(option).setDescription("Which prayer's Adhan to play (default: Fajr)"),
  ),
  forManagers('adhan-reload', 'Read changes from the dashboard right now'),
  forEveryone('adhan-times', "Show today's prayer times for this server"),
  forEveryone('adhan-config', 'Show the Adhan settings of this server'),
  new SlashCommandBuilder()
    .setName('adhan-dm')
    .setDescription('Set up personal DM prayer notifications')
    .addSubcommand((sub) =>
      sub
        .setName('setup')
        .setDescription('Configure personal DM notifications for your location')
        .addStringOption(city)
        .addStringOption(country)
        .addStringOption(timezone)
        .addIntegerOption(method),
    )
    .addSubcommand((sub) => sub.setName('disable').setDescription('Pause your personal DM notifications'))
    .addSubcommand((sub) => sub.setName('status').setDescription('Show your current personal notification settings')),
  new SlashCommandBuilder().setName('adhan-help').setDescription('Show all available Adhan bot commands'),
];
