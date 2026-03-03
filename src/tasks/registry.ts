import { FastifyInstance } from 'fastify';
type SysJobModel = {
  invokeTarget: string;
};

export type TaskRunner = (fastify: FastifyInstance, job: SysJobModel) => Promise<string | void>;

const taskRegistry: Record<string, TaskRunner> = {
  helloTask: async () => {
    return 'HelloTask executed';
  },
  sessionCleanup: async (fastify) => {
    const onlineCount = await fastify.prisma.loginLog.count({
      where: { status: 0 },
    });
    return `session cleanup simulated, recent login success count=${onlineCount}`;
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
