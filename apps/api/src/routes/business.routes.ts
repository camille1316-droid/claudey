import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { getDb } from '../db/index';
import { business_profiles } from '../db/schema';
import { nanoid } from 'nanoid';

const profileSchema = z.object({
  brand_name: z.string().min(1),
  description: z.string().optional(),
  target_audience: z.string().optional(),
  brand_voice: z.string().optional(),
  tone_notes: z.string().optional(),
  key_messages: z.array(z.string()).default([]),
  products: z.array(z.object({ name: z.string(), description: z.string() })).default([]),
  default_hashtags: z.array(z.string()).default([]),
  ig_posting_prefs: z
    .object({ preferred_times: z.array(z.string()), frequency: z.string() })
    .optional(),
  tt_posting_prefs: z
    .object({ preferred_times: z.array(z.string()), frequency: z.string() })
    .optional(),
});

const businessRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.addHook('preHandler', async (req, reply) => {
    if (!req.user) return reply.status(401).send({ error: 'Not authenticated' });
  });

  fastify.get('/', async (request, reply) => {
    const db = getDb();
    const [profile] = await db
      .select()
      .from(business_profiles)
      .where(eq(business_profiles.user_id, request.user!.id));

    if (!profile) return reply.status(404).send({ error: 'No business profile found' });

    return reply.send({
      ...profile,
      key_messages: JSON.parse(profile.key_messages),
      products: JSON.parse(profile.products),
      default_hashtags: JSON.parse(profile.default_hashtags),
      ig_posting_prefs: profile.ig_posting_prefs ? JSON.parse(profile.ig_posting_prefs) : null,
      tt_posting_prefs: profile.tt_posting_prefs ? JSON.parse(profile.tt_posting_prefs) : null,
    });
  });

  fastify.put('/', async (request, reply) => {
    const body = profileSchema.safeParse(request.body);
    if (!body.success) return reply.status(400).send({ error: body.error.flatten() });

    const db = getDb();
    const userId = request.user!.id;
    const [existing] = await db
      .select()
      .from(business_profiles)
      .where(eq(business_profiles.user_id, userId));

    const data = {
      brand_name: body.data.brand_name,
      description: body.data.description ?? null,
      target_audience: body.data.target_audience ?? null,
      brand_voice: body.data.brand_voice ?? null,
      tone_notes: body.data.tone_notes ?? null,
      key_messages: JSON.stringify(body.data.key_messages),
      products: JSON.stringify(body.data.products),
      default_hashtags: JSON.stringify(body.data.default_hashtags),
      ig_posting_prefs: body.data.ig_posting_prefs
        ? JSON.stringify(body.data.ig_posting_prefs)
        : null,
      tt_posting_prefs: body.data.tt_posting_prefs
        ? JSON.stringify(body.data.tt_posting_prefs)
        : null,
      updated_at: Date.now(),
    };

    if (existing) {
      await db
        .update(business_profiles)
        .set(data)
        .where(eq(business_profiles.user_id, userId));
      return reply.send({ ok: true });
    }

    await db.insert(business_profiles).values({ id: nanoid(), user_id: userId, ...data });
    return reply.status(201).send({ ok: true });
  });
};

export default businessRoutes;
