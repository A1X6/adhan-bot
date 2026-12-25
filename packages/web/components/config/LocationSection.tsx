'use client'

import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { Eye, Loader2 } from 'lucide-react'
import { PrayerTimesPreview } from './PrayerTimesPreview'
import { CALCULATION_METHODS, COMMON_TIMEZONES, TIMEZONE_REGIONS } from '@adhan/shared'
import type { Place } from '@adhan/shared/settings'

interface LocationSectionProps {
  place: Place
  onChange: (part: Partial<Place>) => void
  times: { name: string; time: string }[] | null
  onPreview: () => void
  isPreviewing: boolean
}

export function LocationSection({ place, onChange, times, onPreview, isPreviewing }: LocationSectionProps) {
  const { city, country, timezone, method } = place
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <Label htmlFor="city">City</Label>
          <Input
            id="city"
            value={city}
            onChange={(e) => onChange({ city: e.target.value })}
            placeholder="e.g. Cairo"
            className="mt-1.5 bg-secondary"
          />
        </div>
        <div>
          <Label htmlFor="country">Country</Label>
          <Input
            id="country"
            value={country}
            onChange={(e) => onChange({ country: e.target.value })}
            placeholder="e.g. Egypt"
            className="mt-1.5 bg-secondary"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <Label>Timezone</Label>
          <Select value={timezone} onValueChange={(value) => onChange({ timezone: value })}>
            <SelectTrigger className="mt-1.5 bg-secondary">
              <SelectValue placeholder="Select timezone..." />
            </SelectTrigger>
            <SelectContent>
              {TIMEZONE_REGIONS.map((region) => (
                <SelectGroup key={region}>
                  <SelectLabel className="text-xs text-muted-foreground">{region}</SelectLabel>
                  {COMMON_TIMEZONES.filter((tz) => tz.region === region).map((tz) => (
                    <SelectItem key={tz.value} value={tz.value}>
                      {tz.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>Calculation Method</Label>
          <Select value={String(method)} onValueChange={(v) => onChange({ method: Number(v) })}>
            <SelectTrigger className="mt-1.5 bg-secondary">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CALCULATION_METHODS.map((m) => (
                <SelectItem key={m.value} value={String(m.value)}>
                  {m.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onPreview}
          disabled={!city || !country || isPreviewing}
        >
          {isPreviewing ? (
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
          ) : (
            <Eye className="h-4 w-4 mr-2" />
          )}
          Preview Prayer Times
        </Button>

        <PrayerTimesPreview times={times} loading={isPreviewing} />
      </div>
    </div>
  )
}
