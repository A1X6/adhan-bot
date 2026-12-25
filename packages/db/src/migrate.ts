import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'

/** Applies the missing migrations on one connection of its own. Only the bot runs it, when it starts. */
export async function applyMigrations(connectionString: string, migrationsFolder: string): Promise<void> {
  const client = postgres(connectionString, { max: 1, connect_timeout: 10, onnotice: () => {} })
  try {
    await migrate(drizzle({ client }), { migrationsFolder })
  } finally {
    await client.end({ timeout: 5 })
  }
}
