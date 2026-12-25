import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { fetchToday, listTimes } from '@adhan/shared/prayer-times'
import { placeSchema } from '@adhan/shared/settings'
import type { Place } from '@adhan/shared/settings'

/** What both settings forms share: the changes, today's times for the place, the save, and the warning before leaving. */
export function usePlaceForm<Settings extends Place>(address: string, initial: Settings) {
  const [settings, setSettings] = useState(initial)
  const [saved, setSaved] = useState(initial)
  const [times, setTimes] = useState<ReturnType<typeof listTimes> | null>(null)
  const [isPreviewing, setIsPreviewing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const isChanged = JSON.stringify(settings) !== JSON.stringify(saved)

  useEffect(() => {
    if (!isChanged) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [isChanged])

  async function preview() {
    const place = placeSchema.safeParse(settings)
    if (!place.success) return void toast.error('Please fill in the city, country and timezone first.')
    setIsPreviewing(true)
    const found = await fetchToday(place.data).catch(() => null)
    setIsPreviewing(false)
    setTimes(found && listTimes(found))
    if (!found) toast.error('No prayer times were found. Please check the spelling.')
  }

  async function save() {
    setIsSaving(true)
    try {
      const answer = await fetch(address, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(settings) })
      if (!answer.ok) {
        const { error } = await answer.json().catch(() => ({ error: null }))
        return void toast.error(error ?? 'Could not save. Please try again.')
      }
      setSaved(settings)
      toast.success('Saved! The bot uses it within a minute.')
      await preview()
    } catch {
      toast.error('Network error. Please try again.')
    } finally {
      setIsSaving(false)
    }
  }

  return {
    settings,
    change: (part: Partial<Settings>) => setSettings((now) => ({ ...now, ...part })),
    discard: () => setSettings(saved),
    isChanged,
    isSaving,
    isPreviewing,
    preview,
    save,
    times,
  }
}
