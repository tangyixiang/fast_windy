import { FastifyInstance } from 'fastify';
import cron, { ScheduledTask } from 'node-cron';
import { runTaskTarget } from '../tasks/registry';

type SysJobModel = {
  id: number;
  status: number;
  invokeTarget: string;
  cronExpression: string;
};

export class SchedulerService {
  private readonly taskMap = new Map<number, ScheduledTask>();

  constructor(private readonly fastify: FastifyInstance) {}

  async initialize() {
    const db = this.fastify.prisma as any;
    const jobs = (await db.sysJob.findMany()) as SysJobModel[];
    for (const job of jobs) {
      await this.syncJob(job);
    }
  }

  async syncJob(job: SysJobModel) {
    this.stopJob(job.id);

    if (job.status === 1) {
      return;
    }

    if (!cron.validate(job.cronExpression)) {
      this.fastify.log.error(`Invalid cron expression for job ${job.id}: ${job.cronExpression}`);
      return;
    }

    const task = cron.schedule(job.cronExpression, async () => {
      await this.executeJob(job.id);
    });
    this.taskMap.set(job.id, task);
  }

  stopJob(jobId: number) {
    const task = this.taskMap.get(jobId);
    if (task) {
      task.stop();
      task.destroy();
      this.taskMap.delete(jobId);
    }
  }

  async removeJob(jobId: number) {
    this.stopJob(jobId);
  }

  async executeJob(jobId: number) {
    const db = this.fastify.prisma as any;
    const job = (await db.sysJob.findUnique({ where: { id: jobId } })) as SysJobModel | null;
    if (!job) {
      throw new Error('Job not found');
    }

    const start = Date.now();
    try {
      const message = await runTaskTarget(this.fastify, job);
      const cost = Date.now() - start;

      await db.sysLog.create({
        data: {
          username: 'system',
          module: `JOB#${job.id}`,
          method: 'TASK',
          path: job.invokeTarget,
          response: message,
          status: 0,
          cost,
        },
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'unknown error';
      const cost = Date.now() - start;
      await db.sysLog.create({
        data: {
          username: 'system',
          module: `JOB#${job.id}`,
          method: 'TASK',
          path: job.invokeTarget,
          response: message,
          status: 1,
          cost,
        },
      });
      throw err;
    }
  }
}

let schedulerService: SchedulerService | null = null;

export const createSchedulerService = async (fastify: FastifyInstance) => {
  if (!schedulerService) {
    schedulerService = new SchedulerService(fastify);
    await schedulerService.initialize();
  }
  return schedulerService;
};

export const getSchedulerService = () => {
  if (!schedulerService) {
    throw new Error('Scheduler is not initialized');
  }
  return schedulerService;
};
