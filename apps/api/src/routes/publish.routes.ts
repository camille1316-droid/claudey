import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { eq, and } from 'drizzle-orm';
import { getDb } from '../db/index';
import { posts, post_variants, platform_connections } from '../db/schema';
import { publishToInstagram } from '../services/instagram.service';
import { publishPhotoToTikTok, refreshTikTokToken } from '../services/tiktok.service';
import { encrypt } from '../lib/tokenStore';

const publishSchema = z.object({
  platforms: z.array(z.enum(['instagram', 'tiktok'])).min(1),
  image_url: z.string().url().optional(),
});

const publishRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.addHook('preHandler', async (req, reply) => {
    if (!req.user) return reply.status(401).send({ error: 'Not authenticated' });
  });

  fastify.post('/:postId', async (request, reply) => {
    const { postId } = request.params as { postId: string };
    const body = publishSchema.safeParse(request.body);
    if (!body.success) return reply.status(400).send({ error: body.error.flatten() });

    const db = getDb();
    const userId = request.user!.id;

    const [post] = await db
      .select()
      .from(posts)
      .where(and(eq(posts.id, postId), eq(posts.user_id, userId)));

    if (!post) return reply.status(404).send({ error: 'Post not found' });
    if (!['approved', 'scheduled'].includes(post.status)) {
      return reply.status(400).send({ error: 'Post must be approved before publishing' });
    }

    const variants = await db
      .select()
      .from(post_variants)
      .where(eq(post_variants.post_id, postId));

    const results: Record<string, { success: boolean; error?: string; post_id?: string }> = {};

    for (const platform of body.data.platforms) {
      const variant = variants.find((v) => v.platform === platform);
      if (!variant) {
        results[platform] = { success: false, error: 'No variant found for platform' };
        continue;
      }

      const [conn] = await db
        .select()
        .from(platform_connections)
        .where(
          and(
            eq(platform_connections.user_id, userId),
            eq(platform_connections.platform, platform),
          ),
        );

      if (!conn) {
        results[platform] = { success: false, error: 'Platform not connected' };
        continue;
      }

      const caption = variant.edited_caption ?? variant.caption ?? '';
      const hashtags: string[] = variant.edited_hashtags
        ? JSON.parse(variant.edited_hashtags)
        : JSON.parse(variant.hashtags);
      const fullCaption = `${caption}\n\n${hashtags.map((h) => (h.startsWith('#') ? h : `#${h}`)).join(' ')}`;

      try {
        let platformPostId: string;

        if (platform === 'instagram') {
          if (!body.data.image_url) throw new Error('image_url required for Instagram');
          platformPostId = await publishToInstagram({
            ig_user_id: conn.platform_user_id!,
            encrypted_access_token: conn.access_token,
            image_url: body.data.image_url,
            caption: fullCaption,
          });
        } else {
          // TikTok — auto-refresh token if expiring
          let encryptedToken = conn.access_token;
          if (conn.token_expires_at && conn.token_expires_at < Date.now() + 60_000 && conn.refresh_token) {
            const refreshed = await refreshTikTokToken(conn.refresh_token);
            encryptedToken = encrypt(refreshed.access_token);
            await db
              .update(platform_connections)
              .set({
                access_token: encryptedToken,
                refresh_token: encrypt(refreshed.refresh_token),
                token_expires_at: Date.now() + refreshed.expires_in * 1000,
              })
              .where(eq(platform_connections.id, conn.id));
          }

          if (!body.data.image_url) throw new Error('image_url required for TikTok');
          platformPostId = await publishPhotoToTikTok({
            encrypted_access_token: encryptedToken,
            photo_url: body.data.image_url,
            caption: fullCaption,
          });
        }

        await db
          .update(post_variants)
          .set({ platform_post_id: platformPostId, publish_error: null, approved_at: Date.now() })
          .where(eq(post_variants.id, variant.id));

        results[platform] = { success: true, post_id: platformPostId };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        await db
          .update(post_variants)
          .set({ publish_error: message })
          .where(eq(post_variants.id, variant.id));
        results[platform] = { success: false, error: message };
      }
    }

    const allSuccess = Object.values(results).every((r) => r.success);
    await db
      .update(posts)
      .set({
        status: allSuccess ? 'published' : 'failed',
        published_at: allSuccess ? Date.now() : null,
        updated_at: Date.now(),
      })
      .where(eq(posts.id, postId));

    return reply.send({ results });
  });
};

export default publishRoutes;
