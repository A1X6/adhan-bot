'use client'

import { Label } from '@/components/ui/label'
import { AudioPicker } from './AudioPicker'
import { PRAYERS, ARABIC_NAMES } from '@adhan/shared'
import type { Recordings } from '@adhan/shared/settings'

interface AudioSectionProps {
  recordings: Recordings
  onChange: (recordings: Recordings) => void
}

export function AudioSection({ recordings, onChange }: AudioSectionProps) {
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Choose an Adhan reciter for each prayer.
      </p>

      <div className="space-y-4">
        {PRAYERS.map((prayer) => (
          <div key={prayer}>
            <Label className="mb-1.5 flex items-center gap-2">
              <span>{prayer}</span>
              <span className="text-muted-foreground text-xs font-normal">
                {ARABIC_NAMES[prayer]}
              </span>
            </Label>
            <AudioPicker
              value={recordings[prayer]}
              onChange={(url) => onChange({ ...recordings, [prayer]: url })}
            />
          </div>
        ))}
      </div>
    </div>
  )
}
