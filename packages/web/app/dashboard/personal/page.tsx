import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { eq } from 'drizzle-orm'
import { userConfigs } from '@adhan/db/schema'
import { placeSchema } from '@adhan/shared/settings'
import { emptyPlace } from '@/components/config/empty-place'
import { avatarAddress } from '@/lib/avatar'
import { database } from '@/lib/database'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { PersonalConfigForm } from '@/components/config/PersonalConfigForm'
import Link from 'next/link'
import { ArrowLeft, Bell, BookOpen, Clock } from 'lucide-react'

export default async function PersonalNotificationsPage() {
  const session = await auth()
  if (!session) redirect('/signin')

  const [config] = await database()
    .select()
    .from(userConfigs)
    .where(eq(userConfigs.discordId, session.user.id))
    .limit(1)

  const avatarUrl = avatarAddress(session.user, 128)

  const place = placeSchema.safeParse(config)
  const isConfigured = place.success && config?.enabled === true

  return (
    <div>
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to dashboard
      </Link>

      {/* Header */}
      <div className="flex items-start gap-4 mb-8 pb-6 border-b border-border/50">
        <Avatar className="h-12 w-12 rounded-xl ring-1 ring-border/50">
          <AvatarImage src={avatarUrl} alt={session.user.username} />
          <AvatarFallback className="rounded-xl">{session.user.username.charAt(0).toUpperCase()}</AvatarFallback>
        </Avatar>
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-bold tracking-tight">Personal DM Notifications</h1>
            {isConfigured ? (
              <Badge className="bg-emerald-500/15 text-emerald-400 border-emerald-500/20 text-[10px] px-2 py-0">
                Active
              </Badge>
            ) : config ? (
              <Badge variant="outline" className="text-amber-400 border-amber-500/20 text-[10px] px-2 py-0">
                Paused
              </Badge>
            ) : (
              <Badge variant="outline" className="text-muted-foreground text-[10px] px-2 py-0">
                Not set up
              </Badge>
            )}
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Receive prayer alerts with Quran readings directly in your Discord DMs.
          </p>
        </div>
      </div>

      {/* Info cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-8">
        <div className="rounded-lg border border-border/50 bg-card/30 p-4 flex items-start gap-3">
          <Bell className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-medium mb-0.5">5 daily alerts</p>
            <p className="text-[11px] text-muted-foreground/70">One for each prayer time</p>
          </div>
        </div>
        <div className="rounded-lg border border-border/50 bg-card/30 p-4 flex items-start gap-3">
          <BookOpen className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-medium mb-0.5">Quran in a year</p>
            <p className="text-[11px] text-muted-foreground/70">Different verses each prayer</p>
          </div>
        </div>
        <div className="rounded-lg border border-border/50 bg-card/30 p-4 flex items-start gap-3">
          <Clock className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-medium mb-0.5">Your timezone</p>
            <p className="text-[11px] text-muted-foreground/70">Independent from servers</p>
          </div>
        </div>
      </div>

      <PersonalConfigForm initial={{ ...(place.success ? place.data : emptyPlace), enabled: config?.enabled ?? true }} />
    </div>
  )
}
