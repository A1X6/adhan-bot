import { NextResponse } from 'next/server'
import { z } from 'zod'
import { fetchToday, UnknownPlaceError } from '@adhan/shared/prayer-times'
import type { Place } from '@adhan/shared/settings'
import { auth } from './auth'
import { errorText, log } from './log'
import { createSaveLimit } from './save-limit'

const maySave = createSaveLimit(20, 10 * 60_000)

const refuse = (status: number, error: string) => NextResponse.json({ error }, { status })

/** What every save has in common: who is asking, how often, whether the settings are right, and what went wrong. */
export async function saveSettings<Settings extends Place>(
  request: Request,
  schema: z.ZodType<Settings>,
  save: (personId: string, settings: Settings) => Promise<string | null>,
): Promise<NextResponse> {
  const session = await auth()
  if (!session) return refuse(401, 'Please sign in again.')
  if (!maySave(session.user.id)) return refuse(429, 'That is a lot of changes. Please wait a few minutes.')

  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return refuse(400, 'Please check the city, country and timezone.')
  try {
    await fetchToday(parsed.data)
    const refusal = await save(session.user.id, parsed.data)
    return refusal === null ? NextResponse.json({ saved: true }) : refuse(403, refusal)
  } catch (error) {
    if (error instanceof UnknownPlaceError) {
      return refuse(400, `No prayer times were found for ${parsed.data.city}, ${parsed.data.country}. Please check the spelling, or try again later.`)
    }
    log('error', 'settings.not_saved', { error: errorText(error) })
    return refuse(502, 'Could not save right now. Please try again in a moment.')
  }
}
