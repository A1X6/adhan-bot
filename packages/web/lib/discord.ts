import { z } from 'zod'

const API = 'https://discord.com/api/v10'
const TIMEOUT_MS = 8_000
const KEPT_MS = 60_000
const ADMINISTRATOR = 1n << 3n
const MANAGE_GUILD = 1n << 5n
const TEXT_CHANNELS = new Set([0, 5]) // text and announcement

const rights = z.string().regex(/^\d+$/).transform(BigInt)
const guildSchema = z.object({
  name: z.string(),
  icon: z.string().nullable(),
  owner_id: z.string(),
  roles: z.array(z.object({ id: z.string(), permissions: rights })),
})
const memberSchema = z.object({ roles: z.array(z.string()) })
const channelsSchema = z.array(z.object({ id: z.string(), name: z.string().default(''), type: z.number() }))
const ownGuildsSchema = z.array(z.object({ id: z.string(), owner: z.boolean().default(false), permissions: rights }))

export interface ManagedServer {
  id: string
  name: string
  icon: string | null
  channels: { id: string; name: string }[]
}

const mayManage = (permissions: bigint) => (permissions & (ADMINISTRATOR | MANAGE_GUILD)) !== 0n

/** The servers someone manages, as Discord tells it when they sign in. */
export async function managedServerIds(accessToken: string, send: typeof fetch = fetch): Promise<string[]> {
  const answer = await send(`${API}/users/@me/guilds`, {
    headers: { authorization: `Bearer ${accessToken}` },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  if (!answer.ok) throw new Error(`Discord answered ${answer.status}`)
  const servers = ownGuildsSchema.parse(await answer.json())
  return servers.filter(({ owner, permissions }) => owner || mayManage(permissions)).map(({ id }) => id)
}

/**
 * Asks Discord itself whether someone manages a server right now. What they could do when they signed in may have
 * changed since. The answer is kept for a minute.
 */
export function createServerAccess(botToken: string, send: typeof fetch = fetch, now: () => number = Date.now) {
  const kept = new Map<string, { until: number; answer: Promise<ManagedServer | null> }>()

  async function ask<Shape>(path: string, shape: z.ZodType<Shape>): Promise<Shape | null> {
    const answer = await send(`${API}${path}`, {
      headers: { authorization: `Bot ${botToken}` },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    if (answer.status === 403 || answer.status === 404) return null // the bot or the person is not in that server
    if (!answer.ok) throw new Error(`Discord answered ${answer.status}`)
    return shape.parse(await answer.json())
  }

  async function load(serverId: string, personId: string): Promise<ManagedServer | null> {
    const [guild, member] = await Promise.all([
      ask(`/guilds/${serverId}`, guildSchema),
      ask(`/guilds/${serverId}/members/${personId}`, memberSchema),
    ])
    if (guild === null || member === null) return null
    const theirs = new Set([serverId, ...member.roles]) // the role everyone has carries the server's own id
    const permissions = guild.roles.filter(({ id }) => theirs.has(id)).reduce((all, role) => all | role.permissions, 0n)
    if (guild.owner_id !== personId && !mayManage(permissions)) return null
    const channels = (await ask(`/guilds/${serverId}/channels`, channelsSchema)) ?? []
    return {
      id: serverId,
      name: guild.name,
      icon: guild.icon,
      channels: channels
        .filter(({ type }) => TEXT_CHANNELS.has(type))
        .map(({ id, name }) => ({ id, name }))
        .sort((first, second) => first.name.localeCompare(second.name)),
    }
  }

  return function managedServer(serverId: string, personId: string): Promise<ManagedServer | null> {
    const key = `${serverId} ${personId}`
    const time = now()
    for (const [old, { until }] of kept) if (until <= time) kept.delete(old)
    const known = kept.get(key)
    if (known) return known.answer
    const answer = load(serverId, personId)
    kept.set(key, { until: time + KEPT_MS, answer })
    answer.catch(() => kept.delete(key))
    return answer
  }
}

/** See channels, send messages, embed links, connect and speak. A server that wants @here gives that right itself. */
const BOT_RIGHTS = (1 << 10) | (1 << 11) | (1 << 14) | (1 << 20) | (1 << 21)

export function inviteAddress(clientId: string): string {
  const query = new URLSearchParams({ client_id: clientId, permissions: String(BOT_RIGHTS), scope: 'bot applications.commands' })
  return `https://discord.com/oauth2/authorize?${query}`
}
