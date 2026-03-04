import Fastify, { FastifyInstance } from 'fastify';
import fs from 'fs/promises';
import path from 'path';
import { randomUUID } from 'crypto';
import { loggerConfig } from './plugins/logger';
import prismaPlugin from './plugins/prisma';
import redisPlugin from './plugins/redis';
import jwtPlugin from './plugins/jwt';
import { setupLoggingHooks } from './hooks/logging';
import { setupAuthHooks } from './hooks/auth';
import { setupScheduledTasks } from './tasks';
import { success, error } from './utils/response';
import { toErrorResponse } from './utils/http-exception';
import { registerRoutes } from './routes';
import { sessionStore } from './services/session-store';
import { archiveOldLogFiles } from './utils/log-archive';

export const createApp = async (): Promise<FastifyInstance> => {
  const fastify = Fastify({
    logger: loggerConfig,
    genReqId: () => randomUUID(),
    disableRequestLogging: true,
  });

  await archiveOldLogFiles(fastify.log);

  // 注册插件
  await fastify.register(prismaPlugin);
  await fastify.register(redisPlugin);
  await fastify.register(jwtPlugin);

  sessionStore.setRedis(fastify.redis);

  fastify.addHook('onRequest', async (request, reply) => {
    reply.header('Access-Control-Allow-Origin', request.headers.origin || '*');
    reply.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    reply.header('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
    if (request.method === 'OPTIONS') {
      reply.code(204).send();
    }
  });

  // 注册钩子
  setupLoggingHooks(fastify);
  setupAuthHooks(fastify);

  // 基础健康检查路由
  fastify.get('/api/health', async () => {
    return success({ status: 'ok' });
  });

  fastify.get('/uploads/:filename', async (request: any, reply) => {
    const filename = request.params.filename;
    const filePath = path.resolve(process.cwd(), 'uploads', filename);
    try {
      const file = await fs.readFile(filePath);
      return reply.type('application/octet-stream').send(file);
    } catch {
      return reply.code(404).send(error('file not found', 404));
    }
  });

  await fastify.register(registerRoutes);

  // 错误处理
  fastify.setErrorHandler((err: any, request, reply) => {
    const statusCode = Number(err?.statusCode) || 500;
    if (statusCode >= 500) {
      fastify.log.error(err);
    }
    reply.code(statusCode).send(toErrorResponse(err));
  });

  // 启动成功后，初始化定时任务
  fastify.ready(async () => {
    await setupScheduledTasks(fastify);
  });

  return fastify;
};
