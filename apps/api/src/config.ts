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

  META_APP_ID: z.string().default(''),
  META_APP_SECRET: z.string().default(''),
  META_OAUTH_REDIRECT_URI: z.string().default('http://localhost:3001/api/v1/platforms/instagram/callback'),

  TIKTOK_CLIENT_KEY: z.string().default(''),
  TIKTOK_CLIENT_SECRET: z.string().default(''),
  TIKTOK_OAUTH_REDIRECT_URI: z.string().default('http://localhost:3001/api/v1/platforms/tiktok/callback'),

  REDIS_URL: z.string().default(''),

  MEDIA_STORAGE: z.enum(['local', 's3']).default('local'),
  LOCAL_MEDIA_PATH: z.string().default('./data/media'),
  S3_BUCKET: z.string().default(''),
  S3_ENDPOINT: z.string().default(''),
  S3_ACCESS_KEY: z.string().default(''),
  S3_SECRET_KEY: z.string().default(''),
  S3_PUBLIC_URL: z.string().default(''),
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
