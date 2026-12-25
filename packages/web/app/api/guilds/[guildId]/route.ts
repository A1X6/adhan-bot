import { guilds } from '@adhan/db/schema'
import { discordIdSchema, serverSettingsSchema } from '@adhan/shared/settings'
import { database } from '@/lib/database'
import { managedServer } from '@/lib/managed-server'
import { saveSettings } from '@/lib/save'

/** Saves a server's settings, only for someone who manages it now, and only with a channel of that same server. */
export async function PUT(request: Request, { params }: { params: Promise<{ guildId: string }> }) {
  const guildId = discordIdSchema.safeParse((await params).guildId).data
  return saveSettings(request, serverSettingsSchema, async (personId, { recordings, alertChannelId, ...place }) => {
    const server = guildId === undefined ? null : await managedServer(guildId, personId)
    if (server === null) return 'You need the "Manage Server" permission, and the bot must be in that server.'
    if (alertChannelId !== null && !server.channels.some(({ id }) => id === alertChannelId)) return 'That channel is not in this server.'

    const values = {
      ...place,
      alertChannelId,
      adhanUrls: recordings,
      guildName: server.name,
      guildIcon: server.icon,
      botPresent: true,
      configuredBy: personId,
      updatedAt: new Date(),
    }
    await database().insert(guilds).values({ guildId: server.id, ...values }).onConflictDoUpdate({ target: guilds.guildId, set: values })
    return null
  })
}
