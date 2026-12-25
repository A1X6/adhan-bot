import { signIn } from '@/lib/auth'

/** Straight to Discord, and back to the dashboard. */
export async function GET() {
  await signIn('discord', { redirectTo: '/dashboard' })
}
