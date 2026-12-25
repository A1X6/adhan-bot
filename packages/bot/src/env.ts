import { z } from 'zod';

const environmentSchema = z.object({
  DISCORD_BOT_TOKEN: z.string().trim().min(50),
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  SITE_URL: z.url({ protocol: /^https?$/ }),
  HEALTH_PORT: z.coerce.number().int().min(1).max(65_535).default(3001),
  OTEL_EXPORTER_OTLP_ENDPOINT: z.string().optional(),
});

export type Environment = z.infer<typeof environmentSchema>;

/** Names every missing or wrong setting, and never a value. */
export function readEnvironment(env: Record<string, string | undefined>): Environment {
  const parsed = environmentSchema.safeParse(env);
  if (parsed.success) return parsed.data;
  const names = [...new Set(parsed.error.issues.map((issue) => issue.path.join('.')))];
  throw new Error(`Missing or wrong settings: ${names.join(', ')}. They are listed in packages/bot/.env.example.`);
}
