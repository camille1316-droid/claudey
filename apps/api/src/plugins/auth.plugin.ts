import fp from 'fastify-plugin';
import type { FastifyPluginAsync, FastifyRequest } from 'fastify';
import { Lucia } from 'lucia';
import { DrizzleSQLiteAdapter } from '@lucia-auth/adapter-drizzle';
import { getDb } from '../db/index';
import { sessions, users } from '../db/schema';

declare module 'fastify' {
  interface FastifyRequest {
    user: { id: string; email: string } | null;
    session: { id: string } | null;
  }
}

let _lucia: Lucia | undefined;

export function getLucia(): Lucia {
  if (_lucia) return _lucia;
  const db = getDb();
  const adapter = new DrizzleSQLiteAdapter(db as never, sessions, users);
  _lucia = new Lucia(adapter, {
    sessionCookie: {
      attributes: { secure: process.env.NODE_ENV === 'production' },
    },
    getUserAttributes: (attrs) => ({ email: (attrs as { email: string }).email }),
  });
  return _lucia;
}

const authPlugin: FastifyPluginAsync = async (fastify) => {
  fastify.decorateRequest('user', null);
  fastify.decorateRequest('session', null);

  fastify.addHook('preHandler', async (request: FastifyRequest) => {
    const lucia = getLucia();
    const cookieName = lucia.sessionCookieName;
    const sessionId = request.cookies[cookieName];

    if (!sessionId) {
      request.user = null;
      request.session = null;
      return;
    }

    const { session, user } = await lucia.validateSession(sessionId);
    if (!session) {
      request.user = null;
      request.session = null;
      return;
    }

    request.user = { id: user.id, email: (user as { id: string; email: string }).email };
    request.session = { id: session.id };
  });
};

export default fp(authPlugin);
