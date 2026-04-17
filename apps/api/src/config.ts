import { z } from 'zod';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(3001),
  HOST: z.string().default('0.0.0.0'),
  APP_URL: z.string().default('http://localhost:5173'),

  SESSION_SECRET: z.string().min(16),
  ENCRYPTION_SECRET: z.string().length(64),

  DATABASE_URL: z.string().default('file:./data/socialforge.db'),

  ANTHROPIC_API_KEY: z.string().min(1),
  CLAUDE_MODEL: z.string().default('claude-sonnet-4-6'),

});

export type Config = z.infer<typeof schema>;

let _config: Config | undefined;

export function getConfig(): Config {
  if (_config) return _config;
  const result = schema.safeParse(process.env);
  if (!result.success) {
    console.error('Invalid environment configuration:');
    for (const issue of result.error.issues) {
      console.error(`  ${issue.path.join('.')}: ${issue.message}`);
    }
    process.exit(1);
  }
  _config = result.data;
  return _config;
}
