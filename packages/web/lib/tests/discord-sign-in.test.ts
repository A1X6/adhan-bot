import assert from 'node:assert/strict'
import { afterEach, describe, it, mock } from 'node:test'
import { Auth } from '@auth/core'
import { discordSignIn } from '../discord-sign-in'
import { createSignInLogger } from '../sign-in-log'

const SITE = 'https://adhan.example.com/api/auth'
const lines: { level: string; event: string; reason?: unknown }[] = []
const config = {
  basePath: '/api/auth',
  trustHost: true,
  secret: 'a-secret-only-for-this-test-0123456789',
  logger: createSignInLogger((level, event, fields) => lines.push({ level, event, reason: fields?.reason })),
  providers: [discordSignIn({ clientId: '100000000000000001', clientSecret: 'only-for-this-test' })],
}
const cookiesOf = (answer: Response) => answer.headers.getSetCookie().map((cookie) => cookie.split(';')[0])

/** Runs the whole sign-in as a browser would, with these fields in Discord's answer. */
async function signIn(answer: Record<string, string>) {
  const csrf = await Auth(new Request(`${SITE}/csrf`), config)
  const { csrfToken } = JSON.parse(await csrf.text())
  const start = await Auth(
    new Request(`${SITE}/signin/discord`, {
      method: 'POST',
      headers: { cookie: cookiesOf(csrf).join('; '), 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ csrfToken }),
    }),
    config,
  )
  const asked = new URL(start.headers.get('location') ?? '')
  const back = new URL(`${SITE}/callback/discord`)
  for (const [name, value] of Object.entries(answer)) back.searchParams.set(name, value)
  const state = asked.searchParams.get('state')
  if (state) back.searchParams.set('state', state)
  const cookie = [...cookiesOf(csrf), ...cookiesOf(start)].join('; ')
  return { asked, end: await Auth(new Request(back, { headers: { cookie } }), config) }
}

describe('signing in with Discord', () => {
  afterEach(() => {
    mock.restoreAll()
    lines.length = 0
  })

  const discordAnswers = () =>
    mock.method(globalThis, 'fetch', async (input: string | URL | Request) => {
      const address = input instanceof Request ? input.url : String(input)
      if (address === 'https://discord.com/api/oauth2/token') return Response.json({ access_token: 'a', token_type: 'Bearer', scope: 'identify guilds' })
      if (address === 'https://discord.com/api/users/@me') return Response.json({ id: '1', username: 'someone', avatar: null, discriminator: '0' })
      throw new Error(`Unexpected address: ${address}`)
    })

  it('works with the name Discord gives itself, and asks for no email', async () => {
    discordAnswers()
    const { asked, end } = await signIn({ code: 'one-time-code', iss: 'https://discord.com' })
    assert.equal(asked.origin + asked.pathname, 'https://discord.com/api/oauth2/authorize')
    assert.equal(asked.searchParams.get('scope'), 'identify guilds')
    assert.equal(end.status, 302)
    assert.doesNotMatch(end.headers.get('location') ?? '', /error/)
    assert.ok(end.headers.getSetCookie().some((cookie) => /session-token=ey/.test(cookie)))
    assert.deepEqual(lines, [])
  })

  it('is no error when the person presses Cancel', async () => {
    discordAnswers()
    await signIn({ error: 'access_denied', iss: 'https://discord.com' })
    assert.deepEqual(lines.map(({ level, event }) => ({ level, event })), [{ level: 'info', event: 'signin.cancelled' }])
  })

  it('is refused, and written to the log, when the answer comes from someone else', async () => {
    const fetched = discordAnswers()
    const { end } = await signIn({ code: 'one-time-code', iss: 'https://not-discord.example.com' })
    assert.match(end.headers.get('location') ?? '', /error/)
    assert.equal(fetched.mock.callCount(), 0)
    assert.deepEqual(lines.map(({ level, event }) => ({ level, event })), [{ level: 'error', event: 'signin.failed' }])
    assert.match(String(lines[0]?.reason), /iss/)
    assert.equal(end.headers.getSetCookie().some((cookie) => /session-token=ey/.test(cookie)), false)
  })
})
