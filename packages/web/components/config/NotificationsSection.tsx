'use client'

import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Bell, BellOff } from 'lucide-react'

interface Channel {
  id: string
  name: string
}

interface NotificationsSectionProps {
  alertChannelId: string
  setAlertChannelId: (v: string) => void
  channels: Channel[]
}

export function NotificationsSection({
  alertChannelId,
  setAlertChannelId,
  channels,
}: NotificationsSectionProps) {
  return (
    <div className="space-y-6">
      <div>
        <Label>Text Alert Channel</Label>
        <p className="text-xs text-muted-foreground mt-0.5 mb-2">
          The bot will send a Quran verse embed at each prayer time.
        </p>
        <Select value={alertChannelId || '__disabled__'} onValueChange={(v) => setAlertChannelId(v === '__disabled__' ? '' : v)}>
          <SelectTrigger className="max-w-sm bg-secondary">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__disabled__">
              <span className="flex items-center gap-2">
                <BellOff className="h-3.5 w-3.5 text-muted-foreground" />
                Disabled — no text alerts
              </span>
            </SelectItem>
            {channels.map((ch) => (
              <SelectItem key={ch.id} value={ch.id}>
                <span className="flex items-center gap-2">
                  <Bell className="h-3.5 w-3.5 text-emerald-400" />
                  #{ch.name}
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {channels.length === 0 && (
          <p className="text-xs text-amber-400/80 mt-2">
            Make sure the bot is in this server to see channels.
          </p>
        )}
      </div>

      {/* Preview of what the alert looks like */}
      {alertChannelId && (
        <div className="bg-secondary rounded-lg p-4 max-w-md">
          <p className="text-xs text-muted-foreground mb-2">Preview of text alerts:</p>
          <div className="border-l-4 border-emerald-500 bg-background rounded-r-md p-3">
            <div className="text-emerald-400 font-semibold text-xs mb-1">
              Dhuhr — الظهر
            </div>
            <div className="text-xs text-muted-foreground">
              It&apos;s time for Dhuhr prayer
            </div>
            <p className="text-[10px] text-muted-foreground/60 mt-1 italic">
              &quot;Indeed, prayer has been decreed upon the believers...&quot;
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
