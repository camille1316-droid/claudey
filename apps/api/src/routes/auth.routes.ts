import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { getDb } from '../db/index';
import { users } from '../db/schema';
import { getLucia } from '../plugins/auth.plugin';
import { hash, verify } from '@node-rs/argon2';
import { nanoid } from 'nanoid';

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

const authRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.post('/login', async (request, reply) => {
    const body = loginSchema.safeParse(request.body);
    if (!body.success) return reply.status(400).send({ error: 'Invalid credentials' });

    const db = getDb();
    const lucia = getLucia();
    const [user] = await db.select().from(users).where(eq(users.email, body.data.email));

    if (!user) {
      // Constant-time comparison to avoid timing attacks
      await hash('placeholder');
      return reply.status(401).send({ error: 'Invalid credentials' });
    }

    const valid = await verify(user.hashed_password, body.data.password);
    if (!valid) return reply.status(401).send({ error: 'Invalid credentials' });

    const session = await lucia.createSession(user.id, {});
    const cookie = lucia.createSessionCookie(session.id);
    reply.setCookie(cookie.name, cookie.value, cookie.attributes);
    return reply.send({ ok: true, user: { id: user.id, email: user.email } });
  });

  fastify.post('/register', async (request, reply) => {
    const body = loginSchema.safeParse(request.body);
    if (!body.success) return reply.status(400).send({ error: 'Invalid input' });

    const db = getDb();
    const lucia = getLucia();

    const existing = await db.select().from(users).where(eq(users.email, body.data.email));
    if (existing.length > 0) return reply.status(409).send({ error: 'Email already registered' });

    const hashed = await hash(body.data.password);
    const id = nanoid();
    await db.insert(users).values({ id, email: body.data.email, hashed_password: hashed, created_at: Date.now() });

    const session = await lucia.createSession(id, {});
    const cookie = lucia.createSessionCookie(session.id);
    reply.setCookie(cookie.name, cookie.value, cookie.attributes);
    return reply.status(201).send({ ok: true, user: { id, email: body.data.email } });
  });

  fastify.post('/logout', async (request, reply) => {
    if (!request.session) return reply.status(401).send({ error: 'Not authenticated' });
    const lucia = getLucia();
    await lucia.invalidateSession(request.session.id);
    const blank = lucia.createBlankSessionCookie();
    reply.setCookie(blank.name, blank.value, blank.attributes);
    return reply.send({ ok: true });
  });

  fastify.get('/me', async (request, reply) => {
    if (!request.user) return reply.status(401).send({ error: 'Not authenticated' });
    return reply.send({ user: request.user });
  });
};

export default authRoutes;
