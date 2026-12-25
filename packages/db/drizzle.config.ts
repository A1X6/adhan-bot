import { defineConfig } from 'drizzle-kit'

// Only writes and checks the migration files, so it needs no database address.
export default defineConfig({
  schema: './src/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
})
