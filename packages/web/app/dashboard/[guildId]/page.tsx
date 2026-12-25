import { eq } from 'drizzle-orm'
import { ArrowLeft, Calendar } from 'lucide-react'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { guilds as guildsTable } from '@adhan/db/schema'
import { discordIdSchema, placeSchema, readRecordings } from '@adhan/shared/settings'
import { ConfigFormWrapper } from '@/components/config/ConfigFormWrapper'
import { emptyPlace } from '@/components/config/empty-place'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { auth } from '@/lib/auth'
import { database } from '@/lib/database'
import { managedServer } from '@/lib/managed-server'

export default async function GuildConfigPage({ params }: { params: Promise<{ guildId: string }> }) {
  const session = await auth()
  if (!session) redirect('/signin')
  const guildId = discordIdSchema.safeParse((await params).guildId).data
  const server = guildId === undefined ? null : await managedServer(guildId, session.user.id)
  if (server === null) notFound()

  const [row] = await database().select().from(guildsTable).where(eq(guildsTable.guildId, server.id)).limit(1)
  const place = placeSchema.safeParse(row)
  const alertChannelId = server.channels.some(({ id }) => id === row?.alertChannelId) ? (row?.alertChannelId ?? null) : null
  const iconUrl = server.icon ? `https://cdn.discordapp.com/icons/${server.id}/${server.icon}.png?size=128` : null

  return (
    <div>
      {/* Back link */}
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to servers
      </Link>

      {/* Guild header */}
      <div className="flex items-center gap-4 mb-8 pb-6 border-b border-border/50">
        <Avatar className="h-12 w-12 rounded-xl ring-1 ring-border/50">
          {iconUrl && <AvatarImage src={iconUrl} alt="" />}
          <AvatarFallback className="rounded-xl bg-secondary text-lg font-medium">
            {server.name.charAt(0).toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <div>
          <h1 className="text-xl font-bold tracking-tight">{server.name}</h1>
          <div className="flex items-center gap-3 mt-1.5">
            {place.success ? (
              <Badge className="bg-emerald-500/15 text-emerald-400 border-emerald-500/20 text-[10px] px-2 py-0">
                Configured
              </Badge>
            ) : (
              <Badge variant="outline" className="text-muted-foreground text-[10px] px-2 py-0">
                Not configured
              </Badge>
            )}
            {place.success && row?.updatedAt && (
              <span className="text-xs text-muted-foreground/60 flex items-center gap-1">
                <Calendar className="h-3 w-3" />
                Updated {row.updatedAt.toLocaleDateString('en-GB')}
              </span>
            )}
          </div>
        </div>
      </div>

      <ConfigFormWrapper
        guildId={server.id}
        channels={server.channels}
        initial={{ ...(place.success ? place.data : emptyPlace), alertChannelId, recordings: readRecordings(row?.adhanUrls) }}
      />
    </div>
  )
}
