import { createDb } from '@adhan/db'
import type { Db } from '@adhan/db'
import { environment } from './environment'

let connected: Db | undefined

export function database(): Db {
  connected ??= createDb(environment().DATABASE_URL)
  return connected
}
