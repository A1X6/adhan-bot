import { NextResponse } from 'next/server'
import { inviteAddress } from '@/lib/discord'
import { environment } from '@/lib/environment'

export const dynamic = 'force-dynamic'

/** The page where Discord asks which server to add the bot to. */
export function GET() {
  return NextResponse.redirect(inviteAddress(environment().AUTH_DISCORD_ID))
}
