import { signOut } from '@/lib/auth'

/** Only by POST, and the session cookie is not sent from other sites, so nobody else can sign a person out. */
export async function POST() {
  await signOut({ redirectTo: '/' })
}
