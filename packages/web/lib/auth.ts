import NextAuth from 'next-auth'
import type { DefaultSession } from 'next-auth'
import { z } from 'zod'
import { users } from '@adhan/db/schema'
import { database } from './database'
import { managedServerIds } from './discord'
import { discordSignIn } from './discord-sign-in'
import { log } from './log'
import { createSignInLogger } from './sign-in-log'

declare module 'next-auth' {
  interface Session {
    user: { id: string; username: string; avatar: string | null; serverIds: string[] } & DefaultSession['user']
  }
}

const SESSION_SECONDS = 7 * 24 * 60 * 60

const profileSchema = z.object({ id: z.string(), username: z.string(), avatar: z.string().nullable() })
const personSchema = z.object({
  person: z.object({ id: z.string(), username: z.string(), avatar: z.string().nullable(), serverIds: z.array(z.string()) }),
})

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true, // the site runs behind a proxy, and AUTH_URL names its address
  session: { strategy: 'jwt', maxAge: SESSION_SECONDS },
  providers: [discordSignIn()],
  logger: createSignInLogger(log),
  callbacks: {
    async jwt({ token, account, profile }) {
      if (!account?.access_token) return token
      const { id, username, avatar } = profileSchema.parse(profile)
      const serverIds = await managedServerIds(account.access_token)
      const values = { username, avatar, adminGuildIds: serverIds, updatedAt: new Date() }
      await database().insert(users).values({ discordId: id, ...values }).onConflictDoUpdate({ target: users.discordId, set: values })
      return { sub: id, person: { id, username, avatar, serverIds } }
    },
    session({ session, token }) {
      const { person } = personSchema.parse(token)
      return { ...session, user: { ...person, name: person.username, email: '', emailVerified: null } }
    },
  },
})
