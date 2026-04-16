# SocialForge

AI-powered social media automation for digital marketers. Generate platform-native Instagram and TikTok content using Claude, review and edit drafts, then publish — all from one dashboard.

## Features

- **Business Profile Hub** — Store your brand voice, target audience, key messages, products, and hashtag bank in one place
- **AI Content Generation** — Claude generates platform-optimized captions, hooks, and hashtags for Instagram and TikTok in parallel
- **Review Board** — Kanban-style queue: Drafts → Approved → Scheduled → Published
- **Live Previews** — See exactly how your post will look on Instagram and TikTok before publishing
- **Direct Publishing** — Publish to Instagram and TikTok with one click

## Prerequisites

- Node.js 20+, pnpm 9+
- A [Meta Developer](https://developers.facebook.com) app with `instagram_content_publish` permissions
- A [TikTok Developer](https://developers.tiktok.com) app with `video.publish` scope
- An [Anthropic API key](https://console.anthropic.com)

## Local Development

```bash
# 1. Clone and install
git clone <repo>
cd socialforge
pnpm install

# 2. Configure environment
cp .env.example apps/api/.env
# Edit apps/api/.env with your API keys

# 3. Run database migrations
cd apps/api && pnpm db:generate && pnpm db:migrate && cd ../..

# 4. Start both servers (hot reload)
pnpm dev
```

- Frontend: http://localhost:5173
- API: http://localhost:3001

## Docker (Self-Hosted)

```bash
cp .env.example .env
# Edit .env with your credentials
docker-compose up -d
```

## Environment Variables

See `.env.example` for all required variables. Key ones:

| Variable | Description |
|---|---|
| `ANTHROPIC_API_KEY` | Your Anthropic API key |
| `SESSION_SECRET` | Random 32+ char string for session signing |
| `ENCRYPTION_SECRET` | 64-char hex string for OAuth token encryption |
| `META_APP_ID` / `META_APP_SECRET` | From Meta Developer Console |
| `TIKTOK_CLIENT_KEY` / `TIKTOK_CLIENT_SECRET` | From TikTok Developer Console |

## Setting Up Social Platforms

### Instagram
1. Create a Meta app at https://developers.facebook.com
2. Add the Instagram Graph API product
3. Request `instagram_basic` and `instagram_content_publish` permissions
4. Set redirect URI to `http://localhost:3001/api/v1/platforms/instagram/callback`
5. **Your Instagram account must be a Professional (Creator or Business) account linked to a Facebook Page**

### TikTok
1. Create an app at https://developers.tiktok.com
2. Add `user.info.basic` and `video.publish` scopes
3. Set redirect URI to `http://localhost:3001/api/v1/platforms/tiktok/callback`

## Tech Stack

- **Frontend**: React 18, Vite, TypeScript, Tailwind CSS
- **Backend**: Fastify, TypeScript, Drizzle ORM, SQLite
- **AI**: Anthropic Claude (`claude-sonnet-4-6`)
- **Auth**: Lucia (session-based)
- **Monorepo**: pnpm workspaces
