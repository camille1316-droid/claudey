import Fastify from 'fastify';
import cookie from '@fastify/cookie';
import cors from '@fastify/cors';
import rateLimit from '@fastify/rate-limit';
import authPlugin from './plugins/auth.plugin';
import authRoutes from './routes/auth.routes';
import businessRoutes from './routes/business.routes';
import generateRoutes from './routes/generate.routes';
import postsRoutes from './routes/posts.routes';
import platformsRoutes from './routes/platforms.routes';
import publishRoutes from './routes/publish.routes';
import { getConfig } from './config';

export async function buildApp() {
  const config = getConfig();

  const app = Fastify({
    logger: config.NODE_ENV !== 'test',
  });

  await app.register(cors, {
    origin: config.APP_URL,
    credentials: true,
  });

  await app.register(rateLimit, {
    max: 100,
    timeWindow: '1 minute',
  });

  await app.register(cookie);
  await app.register(authPlugin);

  await app.register(authRoutes, { prefix: '/api/v1/auth' });
  await app.register(businessRoutes, { prefix: '/api/v1/business' });
  await app.register(generateRoutes, { prefix: '/api/v1/generate' });
  await app.register(postsRoutes, { prefix: '/api/v1/posts' });
  await app.register(platformsRoutes, { prefix: '/api/v1/platforms' });
  await app.register(publishRoutes, { prefix: '/api/v1/publish' });

  app.get('/health', async () => ({ ok: true }));

  return app;
}
