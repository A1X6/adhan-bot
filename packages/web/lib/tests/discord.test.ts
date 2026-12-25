import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createServerAccess, inviteAddress, managedServerIds } from '../discord'

const SERVER = '100000000000000001'
const PERSON = '200000000000000001'
const MANAGERS = '300000000000000001'

interface Fake {
  owner?: string
  everyone?: string
  managers?: string
  roles?: string[] | null
  isBotThere?: boolean
}

function discord({ owner = 'someone', everyone = '0', managers = '32', roles = [], isBotThere = true }: Fake) {
  const asked: string[] = []
  const send = async (input: string | URL | Request) => {
    const path = new URL(String(input)).pathname.replace('/api/v10', '')
    asked.push(path)
    if (!isBotThere) return new Response('{}', { status: 403 })
    if (path.endsWith('/channels')) return Response.json([{ id: '2', name: 'talk', type: 0 }, { id: '3', name: 'Voice', type: 2 }, { id: '1', name: 'adhan', type: 0 }])
    if (path.includes('/members/')) return roles === null ? new Response('{}', { status: 404 }) : Response.json({ roles })
    return Response.json({ name: 'Mine', icon: null, owner_id: owner, roles: [{ id: SERVER, permissions: everyone }, { id: MANAGERS, permissions: managers }] })
  }
  return { asked, send }
}

const access = (fake: Fake) => createServerAccess('token', discord(fake).send)(SERVER, PERSON)

describe('who may change a server', () => {
  it('is the owner, and everyone with "Manage Server" or "Administrator" right now', async () => {
    assert.ok(await access({ owner: PERSON }))
    assert.ok(await access({ roles: [MANAGERS] }))
    assert.ok(await access({ roles: [MANAGERS], managers: '8' }))
  })

  it('is nobody else', async () => {
    assert.equal(await access({}), null) // a member without the role
    assert.equal(await access({ roles: [MANAGERS], managers: '2048' }), null) // may only send messages
    assert.equal(await access({ roles: null }), null) // left the server
    assert.equal(await access({ owner: PERSON, isBotThere: false }), null)
  })

  it('gets only the text channels of that server', async () => {
    assert.deepEqual((await access({ owner: PERSON }))?.channels, [{ id: '1', name: 'adhan' }, { id: '2', name: 'talk' }])
  })

  it('is asked at Discord once a minute, and again after a failure', async () => {
    const { asked, send } = discord({ owner: PERSON })
    let time = 0
    let isDown = true
    const ask = createServerAccess('token', async (input) => (isDown ? new Response('', { status: 500 }) : send(input)), () => time)
    await assert.rejects(ask(SERVER, PERSON), /Discord answered 500/)
    isDown = false
    await Promise.all([ask(SERVER, PERSON), ask(SERVER, PERSON)])
    assert.equal(asked.length, 3)
    time = 61_000
    await ask(SERVER, PERSON)
    assert.equal(asked.length, 6)
  })
})

describe('the servers of someone who signs in', () => {
  it('are those they own or manage', async () => {
    const servers = [
      { id: '1', owner: true, permissions: '0' },
      { id: '2', owner: false, permissions: '32' },
      { id: '3', owner: false, permissions: '8' },
      { id: '4', owner: false, permissions: '2048' },
    ]
    assert.deepEqual(await managedServerIds('token', async () => Response.json(servers)), ['1', '2', '3'])
  })
})

describe('the invite', () => {
  it('asks only for what the bot uses', () => {
    const address = new URL(inviteAddress('42'))
    const rights = BigInt(address.searchParams.get('permissions') ?? 0)
    assert.equal(rights & (8n | (1n << 17n)), 0n) // never administrator, and never @here
    for (const bit of [10n, 11n, 14n, 20n, 21n]) assert.notEqual(rights & (1n << bit), 0n)
  })
})
