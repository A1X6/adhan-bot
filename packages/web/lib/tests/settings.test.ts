import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { readEnvironment } from '../environment'
import { createSaveLimit } from '../save-limit'

const complete = {
  AUTH_URL: 'https://adhan.example.com',
  DATABASE_URL: 'postgresql://adhan_app:x@db:5432/adhan',
  AUTH_SECRET: 's'.repeat(44),
  AUTH_DISCORD_ID: '1'.repeat(18),
  AUTH_DISCORD_SECRET: 'x'.repeat(32),
  DISCORD_BOT_TOKEN: 'secret-value'.repeat(6),
}

describe('the settings of the website', () => {
  it('are named when missing, without a value', () => {
    assert.ok(readEnvironment(complete))
    assert.throws(() => readEnvironment({ ...complete, AUTH_SECRET: 'short', DATABASE_URL: undefined }), (error: Error) => {
      assert.match(error.message, /DATABASE_URL, AUTH_SECRET/)
      assert.doesNotMatch(error.message, /short|secret-value/)
      return true
    })
  })
})

describe('the save limit', () => {
  it('stops one person who saves too often, and nobody else', () => {
    let time = 0
    const maySave = createSaveLimit(2, 1_000, () => time)
    assert.deepEqual([maySave('a'), maySave('a'), maySave('a'), maySave('b')], [true, true, false, true])
    time = 1_001
    assert.equal(maySave('a'), true)
  })
})
