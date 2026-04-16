import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { getDb } from '../db/index';
import { business_profiles, posts, post_variants, generation_runs } from '../db/schema';
import { generateContent, estimateCostUsd } from '../services/claude.service';
import { buildPrompt } from '../lib/promptBuilder';
import { nanoid } from 'nanoid';
import type { BusinessProfile, Platform } from '@socialforge/shared';

const generateSchema = z.object({
  topic: z.string().min(1),
  platforms: z.array(z.enum(['instagram', 'tiktok'])).min(1),
  tone_override: z.string().optional(),
});

function parseProfile(raw: typeof business_profiles.$inferSelect): BusinessProfile {
  return {
    ...raw,
    key_messages: JSON.parse(raw.key_messages),
    products: JSON.parse(raw.products),
    default_hashtags: JSON.parse(raw.default_hashtags),
    ig_posting_prefs: raw.ig_posting_prefs ? JSON.parse(raw.ig_posting_prefs) : null,
    tt_posting_prefs: raw.tt_posting_prefs ? JSON.parse(raw.tt_posting_prefs) : null,
  } as BusinessProfile;
}

const generateRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.addHook('preHandler', async (req, reply) => {
    if (!req.user) return reply.status(401).send({ error: 'Not authenticated' });
  });

  fastify.post('/', async (request, reply) => {
    const body = generateSchema.safeParse(request.body);
    if (!body.success) return reply.status(400).send({ error: body.error.flatten() });

    const db = getDb();
    const userId = request.user!.id;

    const [rawProfile] = await db
      .select()
      .from(business_profiles)
      .where(eq(business_profiles.user_id, userId));

    if (!rawProfile) {
      return reply.status(400).send({ error: 'Please set up your business profile first' });
    }

    const profile = parseProfile(rawProfile);
    const { topic, platforms, tone_override } = body.data;

    // Fire parallel Claude calls for each platform
    const results = await Promise.allSettled(
      platforms.map((platform) => {
        const { system, userMessage } = buildPrompt(profile, platform as Platform, topic, tone_override);
        return generateContent(system, userMessage).then((res) => ({ platform, res }));
      }),
    );

    const postId = nanoid();
    const now = Date.now();

    await db.insert(posts).values({
      id: postId,
      user_id: userId,
      topic,
      status: 'draft',
      created_at: now,
      updated_at: now,
    });

    let totalInputTokens = 0;
    let totalOutputTokens = 0;
    const variantRows = [];

    for (const result of results) {
      if (result.status === 'rejected') continue;
      const { platform, res } = result.value;
      const parsed = res.parsed as Record<string, unknown>;
      const caption = (parsed.caption as string) ?? '';
      const hashtags = (parsed.hashtags as string[]) ?? [];

      totalInputTokens += res.input_tokens;
      totalOutputTokens += res.output_tokens;

      const variantId = nanoid();
      variantRows.push({
        id: variantId,
        post_id: postId,
        platform,
        caption,
        hashtags: JSON.stringify(hashtags),
        hook: (parsed.hook as string) ?? null,
        cta: (parsed.cta as string) ?? null,
        raw_ai_output: res.raw,
        char_count: caption.length,
      });

      await db.insert(post_variants).values({
        id: variantId,
        post_id: postId,
        platform,
        caption,
        hashtags: JSON.stringify(hashtags),
        hook: (parsed.hook as string) ?? null,
        cta: (parsed.cta as string) ?? null,
        raw_ai_output: res.raw,
        char_count: caption.length,
      });
    }

    await db.insert(generation_runs).values({
      id: nanoid(),
      user_id: userId,
      topic,
      platforms: JSON.stringify(platforms),
      model: (await import('../config').then((m) => m.getConfig())).CLAUDE_MODEL,
      input_tokens: totalInputTokens,
      output_tokens: totalOutputTokens,
      cost_usd: estimateCostUsd(totalInputTokens, totalOutputTokens),
      created_at: now,
    });

    return reply.status(201).send({
      post_id: postId,
      variants: variantRows.map((v) => ({ ...v, hashtags: JSON.parse(v.hashtags) })),
    });
  });

  fastify.get('/history', async (request, reply) => {
    const db = getDb();
    const runs = await db
      .select()
      .from(generation_runs)
      .where(eq(generation_runs.user_id, request.user!.id))
      .orderBy(generation_runs.created_at);

    return reply.send(
      runs.map((r) => ({ ...r, platforms: JSON.parse(r.platforms) })),
    );
  });
};

export default generateRoutes;
