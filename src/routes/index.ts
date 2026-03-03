import { FastifyPluginAsync } from 'fastify';
import { authRoutes } from './modules/auth.routes';
import { userRoutes } from './modules/user.routes';
import { departmentRoutes } from './modules/department.routes';
import { postRoutes } from './modules/post.routes';
import { menuRoutes } from './modules/menu.routes';
import { roleRoutes } from './modules/role.routes';
import { dictRoutes } from './modules/dict.routes';
import { configRoutes } from './modules/config.routes';
import { noticeRoutes } from './modules/notice.routes';
import { logRoutes } from './modules/log.routes';
import { onlineRoutes } from './modules/online.routes';
import { jobRoutes } from './modules/job.routes';

export const registerRoutes: FastifyPluginAsync = async (fastify) => {
  await fastify.register(authRoutes);
  await fastify.register(userRoutes);
  await fastify.register(departmentRoutes);
  await fastify.register(postRoutes);
  await fastify.register(menuRoutes);
  await fastify.register(roleRoutes);
  await fastify.register(dictRoutes);
  await fastify.register(configRoutes);
  await fastify.register(noticeRoutes);
  await fastify.register(logRoutes);
  await fastify.register(onlineRoutes);
  await fastify.register(jobRoutes);
};
