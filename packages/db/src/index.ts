import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from './schema'

export * from './schema'

const STATEMENT_TIMEOUT_MS = 15_000

/** One small pool per program. `close` lets a stopping program end its connections. */
export function createDb(connectionString: string) {
  const client = postgres(connectionString, {
    max: 5,
    connect_timeout: 10,
    connection: { statement_timeout: STATEMENT_TIMEOUT_MS },
  })
  return Object.assign(drizzle({ client, schema }), { close: () => client.end({ timeout: 5 }) })
}

export type Db = ReturnType<typeof createDb>
