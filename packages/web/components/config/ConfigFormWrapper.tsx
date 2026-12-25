'use client'

import { Bell, MapPin, Volume2 } from 'lucide-react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { Place, Recordings } from '@adhan/shared/settings'
import { AudioSection } from './AudioSection'
import { LocationSection } from './LocationSection'
import { NotificationsSection } from './NotificationsSection'
import { SaveBar } from './SaveBar'
import { usePlaceForm } from './use-place-form'

interface ConfigFormWrapperProps {
  guildId: string
  channels: { id: string; name: string }[]
  initial: Place & { alertChannelId: string | null; recordings: Recordings }
}

const TABS = [
  { value: 'location', label: 'Location', icon: MapPin },
  { value: 'notifications', label: 'Notifications', icon: Bell },
  { value: 'audio', label: 'Audio', icon: Volume2 },
]

export function ConfigFormWrapper({ guildId, channels, initial }: ConfigFormWrapperProps) {
  const form = usePlaceForm(`/api/guilds/${guildId}`, initial)

  return (
    <div>
      <Tabs defaultValue="location" className="space-y-6">
        <TabsList className="bg-secondary">
          {TABS.map(({ value, label, icon: Icon }) => (
            <TabsTrigger key={value} value={value} className="gap-2" aria-label={label}>
              <Icon className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{label}</span>
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="location">
          <LocationSection place={form.settings} onChange={form.change} times={form.times} onPreview={form.preview} isPreviewing={form.isPreviewing} />
        </TabsContent>
        <TabsContent value="notifications">
          <NotificationsSection
            alertChannelId={form.settings.alertChannelId ?? ''}
            setAlertChannelId={(id) => form.change({ alertChannelId: id || null })}
            channels={channels}
          />
        </TabsContent>
        <TabsContent value="audio">
          <AudioSection recordings={form.settings.recordings} onChange={(recordings) => form.change({ recordings })} />
        </TabsContent>
      </Tabs>

      {form.isChanged && <SaveBar isSaving={form.isSaving} onDiscard={form.discard} onSave={form.save} />}
    </div>
  )
}
