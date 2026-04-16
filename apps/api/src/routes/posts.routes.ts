import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { eq, and, desc } from 'drizzle-orm';
import { getDb } from '../db/index';
import { posts, post_variants } from '../db/schema';

function parseVariant(v: typeof post_variants.$inferSelect) {
  return {
    ...v,
    hashtags: JSON.parse(v.hashtags),
    edited_hashtags: v.edited_hashtags ? JSON.parse(v.edited_hashtags) : null,
  };
}

const postsRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.addHook('preHandler', async (req, reply) => {
    if (!req.user) return reply.status(401).send({ error: 'Not authenticated' });
  });

  fastify.get('/', async (request, reply) => {
    const db = getDb();
    const query = (request.query as { status?: string }).status;

    const rows = await db
      .select()
      .from(posts)
      .where(eq(posts.user_id, request.user!.id))
      .orderBy(desc(posts.created_at));

    const filtered = query ? rows.filter((p) => p.status === query) : rows;

    const withVariants = await Promise.all(
      filtered.map(async (post) => {
        const variants = await db
          .select()
          .from(post_variants)
          .where(eq(post_variants.post_id, post.id));
        return { ...post, variants: variants.map(parseVariant) };
      }),
    );

    return reply.send(withVariants);
  });

  fastify.get('/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const db = getDb();
    const [post] = await db
      .select()
      .from(posts)
      .where(and(eq(posts.id, id), eq(posts.user_id, request.user!.id)));

    if (!post) return reply.status(404).send({ error: 'Post not found' });

    const variants = await db.select().from(post_variants).where(eq(post_variants.post_id, id));
    return reply.send({ ...post, variants: variants.map(parseVariant) });
  });

  fastify.patch('/:id/approve', async (request, reply) => {
    const { id } = request.params as { id: string };
    const db = getDb();
    await db
      .update(posts)
      .set({ status: 'approved', updated_at: Date.now() })
      .where(and(eq(posts.id, id), eq(posts.user_id, request.user!.id)));
    return reply.send({ ok: true });
  });

  fastify.patch('/:id/discard', async (request, reply) => {
    const { id } = request.params as { id: string };
    const db = getDb();
    await db
      .update(posts)
      .set({ status: 'failed', updated_at: Date.now() })
      .where(and(eq(posts.id, id), eq(posts.user_id, request.user!.id)));
    return reply.send({ ok: true });
  });

  fastify.patch('/:id/schedule', async (request, reply) => {
    const body = z
      .object({ scheduled_for: z.string().datetime() })
      .safeParse(request.body);
    if (!body.success) return reply.status(400).send({ error: 'Invalid datetime' });

    const { id } = request.params as { id: string };
    const db = getDb();
    await db
      .update(posts)
      .set({
        status: 'scheduled',
        scheduled_for: new Date(body.data.scheduled_for).getTime(),
        updated_at: Date.now(),
      })
      .where(and(eq(posts.id, id), eq(posts.user_id, request.user!.id)));
    return reply.send({ ok: true });
  });

  fastify.delete('/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const db = getDb();
    await db
      .delete(posts)
      .where(and(eq(posts.id, id), eq(posts.user_id, request.user!.id)));
    return reply.status(204).send();
  });

  // Edit a variant
  fastify.patch('/:id/variants/:variantId', async (request, reply) => {
    const { id, variantId } = request.params as { id: string; variantId: string };
    const body = z
      .object({
        edited_caption: z.string().optional(),
        edited_hashtags: z.array(z.string()).optional(),
      })
      .safeParse(request.body);
    if (!body.success) return reply.status(400).send({ error: body.error.flatten() });

    const db = getDb();
    const updates: Partial<typeof post_variants.$inferInsert> = {};
    if (body.data.edited_caption !== undefined)
      updates.edited_caption = body.data.edited_caption;
    if (body.data.edited_hashtags !== undefined)
      updates.edited_hashtags = JSON.stringify(body.data.edited_hashtags);

    await db.update(post_variants).set(updates).where(eq(post_variants.id, variantId));
    await db
      .update(posts)
      .set({ updated_at: Date.now() })
      .where(and(eq(posts.id, id), eq(posts.user_id, request.user!.id)));

    return reply.send({ ok: true });
  });
};

export default postsRoutes;
