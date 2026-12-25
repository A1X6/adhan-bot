import { boolean, date, index, integer, jsonb, pgTable, primaryKey, text, timestamp } from 'drizzle-orm/pg-core'

const changedAt = () => ({
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().$onUpdate(() => new Date()),
})

// ─── Settings of a Discord server ────────────────────────────────

export const guilds = pgTable('guilds', {
  guildId: text('guild_id').primaryKey(),
  guildName: text('guild_name'),
  guildIcon: text('guild_icon'),
  city: text('city'),
  country: text('country'),
  timezone: text('timezone'),
  method: integer('method').default(5),
  alertChannelId: text('alert_channel_id'),
  adhanUrls: jsonb('adhan_urls').$type<Record<string, string>>(),
  configuredBy: text('configured_by'),
  /** The bot writes this down itself, so the dashboard needs no question to Discord to list someone's servers. */
  botPresent: boolean('bot_present').default(false).notNull(),
  ...changedAt(),
})

// ─── People who signed in to the dashboard ───────────────────────

export const users = pgTable('users', {
  discordId: text('discord_id').primaryKey(),
  username: text('username').notNull(),
  avatar: text('avatar'),
  adminGuildIds: text('admin_guild_ids').array().default([]),
  ...changedAt(),
})

// ─── Private message settings of a person ────────────────────────

export const userConfigs = pgTable('user_configs', {
  discordId: text('discord_id').primaryKey(),
  city: text('city'),
  country: text('country'),
  timezone: text('timezone'),
  method: integer('method').default(5),
  enabled: boolean('enabled').default(true),
  ...changedAt(),
})

// ─── Prayer times, kept days ahead ───────────────────────────────

export const prayerDays = pgTable(
  'prayer_days',
  {
    place: text('place').notNull(),
    day: date('day', { mode: 'string' }).notNull(),
    times: jsonb('times').$type<Record<string, string>>().notNull(),
  },
  (table) => [primaryKey({ columns: [table.place, table.day] }), index('prayer_days_day_idx').on(table.day)],
)

// ─── What was already sent, so nothing goes out twice ────────────

export const sentPrayers = pgTable(
  'sent_prayers',
  {
    target: text('target').notNull(),
    day: date('day', { mode: 'string' }).notNull(),
    prayer: text('prayer').notNull(),
    sentAt: timestamp('sent_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [primaryKey({ columns: [table.target, table.day, table.prayer] }), index('sent_prayers_day_idx').on(table.day)],
)

export type Guild = typeof guilds.$inferSelect
export type User = typeof users.$inferSelect
export type UserConfig = typeof userConfigs.$inferSelect
