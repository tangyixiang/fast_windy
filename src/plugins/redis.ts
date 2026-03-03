import fp from 'fastify-plugin';
import { FastifyPluginAsync } from 'fastify';
import Redis from 'ioredis';

declare module 'fastify' {
  interface FastifyInstance {
    redis: Redis | null;
  }
}

const redisPlugin: FastifyPluginAsync = fp(async (fastify) => {
  const redisUrl = process.env.REDIS_URL;

  if (!redisUrl) {
    fastify.log.warn('REDIS_URL not set, redis cache is disabled');
    fastify.decorate('redis', null);
    return;
  }

  const redis = new Redis(redisUrl, {
    maxRetriesPerRequest: 1,
    enableReadyCheck: true,
  });

  redis.on('error', (err) => {
    fastify.log.error({ err }, 'Redis error');
  });

  await redis.ping();
  fastify.decorate('redis', redis);

  fastify.addHook('onClose', async () => {
    await redis.quit();
  });
});

export default redisPlugin;
