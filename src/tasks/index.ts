import { FastifyInstance } from 'fastify';
import { createSchedulerService } from '../services/scheduler';

export const setupScheduledTasks = async (fastify: FastifyInstance) => {
  await createSchedulerService(fastify);
};
