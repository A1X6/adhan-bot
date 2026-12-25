import assert from 'node:assert/strict'
import { afterEach, describe, it, mock } from 'node:test'
import { Auth } from '@auth/core'
import { discordSignIn } from '../discord-sign-in'

const SITE = 'https://adhan.example.com/api/auth'
const config = {
  basePath: '/api/auth',
  trustHost: true,
  secret: 'a-secret-only-for-this-test-0123456789',
  logger: { error: () => {}, warn: () => {} },
  providers: [discordSignIn({ clientId: '100000000000000001', clientSecret: 'only-for-this-test' })],
}
const cookiesOf = (answer: Response) => answer.headers.getSetCookie().map((cookie) => cookie.split(';')[0])

/** Runs the whole sign-in as a browser would, with an answer from Discord that carries this issuer. */
async function signIn(issuer: string) {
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
  back.searchParams.set('code', 'one-time-code')
  back.searchParams.set('iss', issuer)
  const state = asked.searchParams.get('state')
  if (state) back.searchParams.set('state', state)
  const cookie = [...cookiesOf(csrf), ...cookiesOf(start)].join('; ')
  return { asked, end: await Auth(new Request(back, { headers: { cookie } }), config) }
}

describe('signing in with Discord', () => {
  afterEach(() => mock.restoreAll())

  const discordAnswers = () =>
    mock.method(globalThis, 'fetch', async (input: string | URL | Request) => {
      const address = input instanceof Request ? input.url : String(input)
      if (address === 'https://discord.com/api/oauth2/token') return Response.json({ access_token: 'a', token_type: 'Bearer', scope: 'identify guilds' })
      if (address === 'https://discord.com/api/users/@me') return Response.json({ id: '1', username: 'someone', avatar: null, discriminator: '0' })
      throw new Error(`Unexpected address: ${address}`)
    })

  it('works with the name Discord gives itself, and asks for no email', async () => {
    discordAnswers()
    const { asked, end } = await signIn('https://discord.com')
    assert.equal(asked.origin + asked.pathname, 'https://discord.com/api/oauth2/authorize')
    assert.equal(asked.searchParams.get('scope'), 'identify guilds')
    assert.equal(end.status, 302)
    assert.doesNotMatch(end.headers.get('location') ?? '', /error/)
    assert.ok(end.headers.getSetCookie().some((cookie) => /session-token=ey/.test(cookie)))
  })

  it('is refused when the answer comes from someone else', async () => {
    const fetched = discordAnswers()
    const { end } = await signIn('https://not-discord.example.com')
    assert.match(end.headers.get('location') ?? '', /error/)
    assert.equal(fetched.mock.callCount(), 0)
    assert.equal(end.headers.getSetCookie().some((cookie) => /session-token=ey/.test(cookie)), false)
  })
})
