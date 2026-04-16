import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core';

export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  email: text('email').notNull().unique(),
  hashed_password: text('hashed_password').notNull(),
  created_at: integer('created_at').notNull(),
});

export const sessions = sqliteTable('sessions', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  expiresAt: integer('expires_at').notNull(),
});

export const business_profiles = sqliteTable('business_profiles', {
  id: text('id').primaryKey(),
  user_id: text('user_id').notNull().unique().references(() => users.id, { onDelete: 'cascade' }),
  brand_name: text('brand_name').notNull(),
  description: text('description'),
  target_audience: text('target_audience'),
  brand_voice: text('brand_voice'),
  tone_notes: text('tone_notes'),
  key_messages: text('key_messages').notNull().default('[]'),
  products: text('products').notNull().default('[]'),
  default_hashtags: text('default_hashtags').notNull().default('[]'),
  ig_posting_prefs: text('ig_posting_prefs'),
  tt_posting_prefs: text('tt_posting_prefs'),
  updated_at: integer('updated_at').notNull(),
});

export const platform_connections = sqliteTable('platform_connections', {
  id: text('id').primaryKey(),
  user_id: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  platform: text('platform').notNull(),
  access_token: text('access_token').notNull(),
  refresh_token: text('refresh_token'),
  token_expires_at: integer('token_expires_at'),
  platform_user_id: text('platform_user_id'),
  platform_username: text('platform_username'),
  scopes: text('scopes').notNull().default('[]'),
  connected_at: integer('connected_at').notNull(),
});

export const posts = sqliteTable('posts', {
  id: text('id').primaryKey(),
  user_id: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  topic: text('topic').notNull(),
  status: text('status').notNull().default('draft'),
  created_at: integer('created_at').notNull(),
  updated_at: integer('updated_at').notNull(),
  scheduled_for: integer('scheduled_for'),
  published_at: integer('published_at'),
});

export const post_variants = sqliteTable('post_variants', {
  id: text('id').primaryKey(),
  post_id: text('post_id').notNull().references(() => posts.id, { onDelete: 'cascade' }),
  platform: text('platform').notNull(),
  caption: text('caption'),
  hashtags: text('hashtags').notNull().default('[]'),
  hook: text('hook'),
  cta: text('cta'),
  raw_ai_output: text('raw_ai_output'),
  edited_caption: text('edited_caption'),
  edited_hashtags: text('edited_hashtags'),
  char_count: integer('char_count').notNull().default(0),
  platform_post_id: text('platform_post_id'),
  publish_error: text('publish_error'),
  approved_at: integer('approved_at'),
});

export const generation_runs = sqliteTable('generation_runs', {
  id: text('id').primaryKey(),
  user_id: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  topic: text('topic').notNull(),
  platforms: text('platforms').notNull().default('[]'),
  model: text('model').notNull(),
  input_tokens: integer('input_tokens').notNull().default(0),
  output_tokens: integer('output_tokens').notNull().default(0),
  cost_usd: real('cost_usd').notNull().default(0),
  created_at: integer('created_at').notNull(),
});
