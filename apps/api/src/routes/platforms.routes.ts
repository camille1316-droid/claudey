import type { FastifyPluginAsync } from 'fastify';
import { eq, and } from 'drizzle-orm';
import { getDb } from '../db/index';
import { platform_connections } from '../db/schema';
import { encrypt, decrypt } from '../lib/tokenStore';
import { exchangeForLongLivedToken } from '../services/instagram.service';
import { refreshTikTokToken } from '../services/tiktok.service';
import { getConfig } from '../config';
import { nanoid } from 'nanoid';

const GRAPH_BASE = 'https://graph.facebook.com/v19.0';
const TIKTOK_AUTH_BASE = 'https://www.tiktok.com/v2/auth/authorize/';

const platformsRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.addHook('preHandler', async (req, reply) => {
    if (!req.user) return reply.status(401).send({ error: 'Not authenticated' });
  });

  fastify.get('/', async (request, reply) => {
    const db = getDb();
    const connections = await db
      .select()
      .from(platform_connections)
      .where(eq(platform_connections.user_id, request.user!.id));

    return reply.send(
      connections.map((c) => ({
        ...c,
        access_token: undefined,
        refresh_token: undefined,
        scopes: JSON.parse(c.scopes),
      })),
    );
  });

  // Instagram OAuth
  fastify.get('/instagram/auth', async (request, reply) => {
    const config = getConfig();
    const url = new URL('https://www.facebook.com/v19.0/dialog/oauth');
    url.searchParams.set('client_id', config.META_APP_ID);
    url.searchParams.set('redirect_uri', config.META_OAUTH_REDIRECT_URI);
    url.searchParams.set(
      'scope',
      'instagram_basic,instagram_content_publish,pages_read_engagement,pages_show_list',
    );
    url.searchParams.set('response_type', 'code');
    return reply.redirect(url.toString());
  });

  fastify.get('/instagram/callback', async (request, reply) => {
    const { code, error } = request.query as { code?: string; error?: string };
    if (error || !code) return reply.redirect(`${getConfig().APP_URL}/connect-platforms?error=ig_denied`);

    const config = getConfig();
    const tokenRes = await fetch(`${GRAPH_BASE}/oauth/access_token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: config.META_APP_ID,
        client_secret: config.META_APP_SECRET,
        redirect_uri: config.META_OAUTH_REDIRECT_URI,
        code,
      }),
    });
    const tokenData = (await tokenRes.json()) as { access_token?: string; error?: { message: string } };
    if (!tokenData.access_token) return reply.redirect(`${config.APP_URL}/connect-platforms?error=ig_token`);

    const { access_token: longToken, expires_in } = await exchangeForLongLivedToken(
      tokenData.access_token,
    );

    // Get IG user info
    const meRes = await fetch(
      `${GRAPH_BASE}/me/accounts?fields=instagram_business_account{id,username}&access_token=${longToken}`,
    );
    const meData = (await meRes.json()) as {
      data?: Array<{ instagram_business_account?: { id: string; username: string } }>;
    };
    const igAccount = meData.data?.[0]?.instagram_business_account;

    const db = getDb();
    const userId = request.user!.id;

    const [existing] = await db
      .select()
      .from(platform_connections)
      .where(
        and(
          eq(platform_connections.user_id, userId),
          eq(platform_connections.platform, 'instagram'),
        ),
      );

    const row = {
      user_id: userId,
      platform: 'instagram' as const,
      access_token: encrypt(longToken),
      token_expires_at: Date.now() + expires_in * 1000,
      platform_user_id: igAccount?.id ?? null,
      platform_username: igAccount?.username ?? null,
      scopes: JSON.stringify(['instagram_basic', 'instagram_content_publish']),
      connected_at: Date.now(),
    };

    if (existing) {
      await db
        .update(platform_connections)
        .set(row)
        .where(eq(platform_connections.id, existing.id));
    } else {
      await db.insert(platform_connections).values({ id: nanoid(), ...row });
    }

    return reply.redirect(`${config.APP_URL}/connect-platforms?success=instagram`);
  });

  fastify.post('/instagram/disconnect', async (request, reply) => {
    const db = getDb();
    await db
      .delete(platform_connections)
      .where(
        and(
          eq(platform_connections.user_id, request.user!.id),
          eq(platform_connections.platform, 'instagram'),
        ),
      );
    return reply.send({ ok: true });
  });

  // TikTok OAuth
  fastify.get('/tiktok/auth', async (request, reply) => {
    const config = getConfig();
    const url = new URL(TIKTOK_AUTH_BASE);
    url.searchParams.set('client_key', config.TIKTOK_CLIENT_KEY);
    url.searchParams.set('redirect_uri', config.TIKTOK_OAUTH_REDIRECT_URI);
    url.searchParams.set('scope', 'user.info.basic,video.publish');
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('state', nanoid(16));
    return reply.redirect(url.toString());
  });

  fastify.get('/tiktok/callback', async (request, reply) => {
    const { code, error } = request.query as { code?: string; error?: string };
    const config = getConfig();
    if (error || !code) return reply.redirect(`${config.APP_URL}/connect-platforms?error=tt_denied`);

    const tokenRes = await fetch('https://open.tiktokapis.com/v2/oauth/token/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_key: config.TIKTOK_CLIENT_KEY,
        client_secret: config.TIKTOK_CLIENT_SECRET,
        code,
        grant_type: 'authorization_code',
        redirect_uri: config.TIKTOK_OAUTH_REDIRECT_URI,
      }),
    });
    const tokenData = (await tokenRes.json()) as {
      access_token?: string;
      refresh_token?: string;
      expires_in?: number;
      open_id?: string;
      error_description?: string;
    };

    if (!tokenData.access_token) {
      return reply.redirect(`${config.APP_URL}/connect-platforms?error=tt_token`);
    }

    // Get username
    const userRes = await fetch(
      'https://open.tiktokapis.com/v2/user/info/?fields=display_name,open_id',
      { headers: { Authorization: `Bearer ${tokenData.access_token}` } },
    );
    const userData = (await userRes.json()) as {
      data?: { user?: { display_name: string; open_id: string } };
    };

    const db = getDb();
    const userId = request.user!.id;

    const [existing] = await db
      .select()
      .from(platform_connections)
      .where(
        and(
          eq(platform_connections.user_id, userId),
          eq(platform_connections.platform, 'tiktok'),
        ),
      );

    const row = {
      user_id: userId,
      platform: 'tiktok' as const,
      access_token: encrypt(tokenData.access_token),
      refresh_token: tokenData.refresh_token ? encrypt(tokenData.refresh_token) : null,
      token_expires_at: Date.now() + (tokenData.expires_in ?? 86400) * 1000,
      platform_user_id: tokenData.open_id ?? userData.data?.user?.open_id ?? null,
      platform_username: userData.data?.user?.display_name ?? null,
      scopes: JSON.stringify(['user.info.basic', 'video.publish']),
      connected_at: Date.now(),
    };

    if (existing) {
      await db
        .update(platform_connections)
        .set(row)
        .where(eq(platform_connections.id, existing.id));
    } else {
      await db.insert(platform_connections).values({ id: nanoid(), ...row });
    }

    return reply.redirect(`${config.APP_URL}/connect-platforms?success=tiktok`);
  });

  fastify.post('/tiktok/disconnect', async (request, reply) => {
    const db = getDb();
    await db
      .delete(platform_connections)
      .where(
        and(
          eq(platform_connections.user_id, request.user!.id),
          eq(platform_connections.platform, 'tiktok'),
        ),
      );
    return reply.send({ ok: true });
  });

  fastify.get('/:platform/validate', async (request, reply) => {
    const { platform } = request.params as { platform: string };
    const db = getDb();
    const [conn] = await db
      .select()
      .from(platform_connections)
      .where(
        and(
          eq(platform_connections.user_id, request.user!.id),
          eq(platform_connections.platform, platform),
        ),
      );

    if (!conn) return reply.send({ connected: false });

    const now = Date.now();
    if (conn.token_expires_at && conn.token_expires_at < now + 60_000) {
      return reply.send({ connected: true, expired: true });
    }

    return reply.send({ connected: true, expired: false, username: conn.platform_username });
  });
};

export default platformsRoutes;
