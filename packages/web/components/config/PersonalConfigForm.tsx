'use client'

import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import type { Place } from '@adhan/shared/settings'
import { LocationSection } from './LocationSection'
import { SaveBar } from './SaveBar'
import { usePlaceForm } from './use-place-form'

export function PersonalConfigForm({ initial }: { initial: Place & { enabled: boolean } }) {
  const form = usePlaceForm('/api/user/config', initial)
  const { enabled } = form.settings

  return (
    <div>
      <div className="flex items-center justify-between bg-secondary rounded-lg p-4 mb-6">
        <div>
          <Label htmlFor="dm-enabled" className="text-sm font-medium">
            DM Notifications
          </Label>
          <p className="text-xs text-muted-foreground mt-0.5">
            {enabled ? 'You will receive prayer alerts via DM' : 'DM notifications are paused'}
          </p>
        </div>
        <Switch id="dm-enabled" checked={enabled} onCheckedChange={(isOn) => form.change({ enabled: isOn })} />
      </div>

      <LocationSection place={form.settings} onChange={form.change} times={form.times} onPreview={form.preview} isPreviewing={form.isPreviewing} />
      {form.isChanged && <SaveBar isSaving={form.isSaving} onDiscard={form.discard} onSave={form.save} />}
    </div>
  )
}
