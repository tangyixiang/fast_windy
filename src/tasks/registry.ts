import { FastifyInstance } from 'fastify';
import { sessionStore } from '../services/session-store';

type SysJobModel = {
  invokeTarget: string;
};

export type TaskRunner = (fastify: FastifyInstance, job: SysJobModel) => Promise<string | void>;

const taskRegistry: Record<string, TaskRunner> = {
  helloTask: async () => {
    return 'HelloTask executed';
  },
  sessionCleanup: async () => {
    const cleanedCount = await sessionStore.cleanInactive(30);
    return `Cleaned ${cleanedCount} inactive online user sessions (inactive > 30 minutes)`;
  },
  logCleanup: async (fastify) => {
    const retentionDays = Number(process.env.LOG_RETENTION_DAYS || 180);
    const expireDate = new Date(Date.now() - retentionDays * 24 * 60 * 60 * 1000);

    const [sysLogRes, loginLogRes] = await Promise.all([
      fastify.prisma.sysLog.deleteMany({
        where: { createTime: { lt: expireDate } },
      }),
      fastify.prisma.loginLog.deleteMany({
        where: { loginTime: { lt: expireDate } },
      }),
    ]);

    return `Cleaned logs older than ${retentionDays} days (${expireDate.toISOString().split('T')[0]}): sysLog deleted=${sysLogRes.count}, loginLog deleted=${loginLogRes.count}`;
  },
};

export const runTaskTarget = async (fastify: FastifyInstance, job: SysJobModel): Promise<string> => {
  const runner = taskRegistry[job.invokeTarget];
  if (!runner) {
    throw new Error(`Task target not found: ${job.invokeTarget}`);
  }
  const message = await runner(fastify, job);
  return message || 'ok';
};

export const listTaskTargets = (): string[] => Object.keys(taskRegistry);
