import { z } from 'zod'

const environmentSchema = z.object({
  /** The site's own address. Behind a proxy the request itself looks like plain http. */
  AUTH_URL: z.url({ protocol: /^https?$/ }),
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  AUTH_SECRET: z.string().trim().min(32),
  AUTH_DISCORD_ID: z.string().regex(/^\d{17,20}$/),
  AUTH_DISCORD_SECRET: z.string().trim().min(20),
  DISCORD_BOT_TOKEN: z.string().trim().min(50),
})

export type Environment = z.infer<typeof environmentSchema>

/** Names every missing or wrong setting, and never a value. */
export function readEnvironment(env: Record<string, string | undefined>): Environment {
  const parsed = environmentSchema.safeParse(env)
  if (parsed.success) return parsed.data
  const names = [...new Set(parsed.error.issues.map((issue) => issue.path.join('.')))]
  throw new Error(`Missing or wrong settings: ${names.join(', ')}. They are listed in packages/web/.env.example.`)
}

let known: Environment | undefined

/** Read at the first request, because the public pages are built without any setting. */
export function environment(): Environment {
  known ??= readEnvironment(process.env)
  return known
}
