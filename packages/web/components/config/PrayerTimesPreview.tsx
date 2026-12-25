'use client'

import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { ARABIC_NAMES } from '@adhan/shared'
import type { PrayerName } from '@adhan/shared'

interface PrayerTime {
  name: string
  time: string
}

interface PrayerTimesPreviewProps {
  times: PrayerTime[] | null
  loading?: boolean
}

export function PrayerTimesPreview({ times, loading }: PrayerTimesPreviewProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mt-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <Card key={i} className="bg-secondary p-3 text-center">
            <Skeleton className="h-3 w-12 mx-auto mb-2" />
            <Skeleton className="h-5 w-14 mx-auto" />
          </Card>
        ))}
      </div>
    )
  }

  if (!times) return null

  return (
    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mt-3">
      {times.map((p) => (
        <Card key={p.name} className="bg-secondary border-border p-3 text-center">
          <div className="text-xs text-muted-foreground mb-0.5">{p.name}</div>
          <div className="text-[10px] text-muted-foreground/60 mb-1">
            {ARABIC_NAMES[p.name as PrayerName] ?? ''}
          </div>
          <div className="text-sm font-mono font-medium">{p.time}</div>
        </Card>
      ))}
    </div>
  )
}
