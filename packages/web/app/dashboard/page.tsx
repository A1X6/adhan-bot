import { auth } from '@/lib/auth'
import { and, eq, inArray } from 'drizzle-orm'
import { guilds as guildsTable, userConfigs } from '@adhan/db/schema'
import { placeSchema } from '@adhan/shared/settings'
import { database } from '@/lib/database'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Plus, ArrowRight, MapPin, Bell, ChevronRight } from 'lucide-react'

export default async function DashboardPage() {
  const session = await auth()
  if (!session) redirect('/signin')

  const db = database()
  const [guilds, [personalConfig]] = await Promise.all([
    session.user.serverIds.length === 0
      ? []
      : db
          .select({ id: guildsTable.guildId, name: guildsTable.guildName, icon: guildsTable.guildIcon, city: guildsTable.city, country: guildsTable.country, timezone: guildsTable.timezone, method: guildsTable.method })
          .from(guildsTable)
          .where(and(inArray(guildsTable.guildId, session.user.serverIds), eq(guildsTable.botPresent, true)))
          .orderBy(guildsTable.guildName),
    db.select().from(userConfigs).where(eq(userConfigs.discordId, session.user.id)).limit(1),
  ])

  const personalActive = personalConfig?.enabled === true && placeSchema.safeParse(personalConfig).success

  return (
    <div>
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Manage prayer times for your Discord servers and personal notifications.
        </p>
      </div>

      {/* Personal DM card */}
      <Link href="/dashboard/personal">
        <div className="group relative rounded-xl border border-border/50 bg-card/50 p-5 mb-8 transition-all duration-300 hover:border-emerald-500/30 hover:bg-card/80 cursor-pointer">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-emerald-500/20 to-emerald-600/10 flex items-center justify-center border border-emerald-500/10">
                <Bell className="h-5 w-5 text-emerald-400" />
              </div>
              <div>
                <div className="flex items-center gap-2.5">
                  <p className="font-medium text-[15px] group-hover:text-white transition-colors">
                    Personal DM Notifications
                  </p>
                  {personalActive ? (
                    <Badge className="bg-emerald-500/15 text-emerald-400 border-emerald-500/20 text-[10px] px-2 py-0">
                      Active
                    </Badge>
                  ) : personalConfig ? (
                    <Badge variant="outline" className="text-amber-400 border-amber-500/20 text-[10px] px-2 py-0">
                      Paused
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="text-muted-foreground text-[10px] px-2 py-0">
                      Not set up
                    </Badge>
                  )}
                </div>
                {personalActive && personalConfig?.city ? (
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-1">
                    <MapPin className="h-3 w-3" />
                    <span>{personalConfig.city}, {personalConfig.country}</span>
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground mt-1">
                    Get prayer alerts sent directly to your Discord DMs
                  </p>
                )}
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-muted-foreground/40 group-hover:text-emerald-400 transition-colors" />
          </div>
        </div>
      </Link>

      {/* Servers section */}
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-lg font-semibold">Your Servers</h2>
        <span className="text-xs text-muted-foreground">{guilds.length} server{guilds.length !== 1 ? 's' : ''}</span>
      </div>

      {guilds.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border/50 bg-card/30 flex flex-col items-center justify-center py-16 px-6">
          <div className="w-12 h-12 rounded-xl bg-secondary/50 flex items-center justify-center mb-4">
            <Plus className="h-5 w-5 text-muted-foreground" />
          </div>
          <p className="text-muted-foreground text-sm mb-1 text-center">
            The bot is not in any of your servers yet
          </p>
          <p className="text-xs text-muted-foreground/60 mb-6 text-center">
            Added it just now? Sign out and in again to see a new server.
          </p>
          <Button size="sm" asChild>
            <a href="/invite" target="_blank" rel="noopener noreferrer">
              <Plus className="h-3.5 w-3.5 mr-1.5" />
              Add Bot to a Server
            </a>
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {guilds.map((guild) => {
            const isConfigured = placeSchema.safeParse(guild).success
            const name = guild.name ?? 'Unnamed server'
            const iconUrl = guild.icon
              ? `https://cdn.discordapp.com/icons/${guild.id}/${guild.icon}.png?size=128`
              : null

            return (
              <Link key={guild.id} href={`/dashboard/${guild.id}`}>
                <div className="group relative rounded-xl border border-border/50 bg-card/50 p-5 h-full transition-all duration-300 hover:border-emerald-500/30 hover:bg-card/80 cursor-pointer">
                  {/* Status indicator dot */}
                  <div className={`absolute top-4 right-4 w-2 h-2 rounded-full ${isConfigured ? 'bg-emerald-400' : 'bg-muted-foreground/30'}`} />

                  <div className="flex items-start gap-3 mb-4">
                    <Avatar className="h-10 w-10 rounded-lg ring-1 ring-border/50">
                      {iconUrl && <AvatarImage src={iconUrl} alt="" />}
                      <AvatarFallback className="rounded-lg bg-secondary text-muted-foreground text-sm font-medium">
                        {name.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-[15px] truncate group-hover:text-white transition-colors">
                        {name}
                      </p>
                      {isConfigured ? (
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-1">
                          <MapPin className="h-3 w-3 shrink-0" />
                          <span>{guild.city}, {guild.country}</span>
                        </div>
                      ) : (
                        <p className="text-xs text-muted-foreground/60 mt-1">
                          Not configured yet
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1 text-xs text-muted-foreground group-hover:text-emerald-400 transition-colors">
                    <span>{isConfigured ? 'Edit configuration' : 'Set up prayer times'}</span>
                    <ArrowRight className="h-3 w-3" />
                  </div>
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
