import { FastifyPluginAsync, FastifyRequest } from 'fastify';
import { success } from '../../utils/response';
import { parsePage, type PageQuery } from '../utils/common';
import { getSchedulerService } from '../../services/scheduler';
import { listTaskTargets } from '../../tasks/registry';
import { integerLikeSchema, nonEmptyStringSchema } from '../utils/schema';
import { validateRequiredFields } from '../utils/validator';

type JobSaveBody = {
  name: string;
  group?: string;
  invokeTarget: string;
  cronExpression: string;
  status?: number | string;
  remark?: string;
};

const jobSaveBodySchema = {
  type: 'object',
  additionalProperties: false,
  required: ['name', 'invokeTarget', 'cronExpression'],
  properties: {
    name: nonEmptyStringSchema,
    group: { type: 'string' },
    invokeTarget: nonEmptyStringSchema,
    cronExpression: nonEmptyStringSchema,
    status: integerLikeSchema,
    remark: { type: 'string' },
  },
} as const;

export const jobRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get<{ Querystring: PageQuery }>('/api/system/jobs', async (request) => {
    const { page, pageSize, skip } = parsePage(request.query);
    const where: any = request.query.keyword
      ? {
          OR: [
            { name: { contains: request.query.keyword } },
            { invokeTarget: { contains: request.query.keyword } },
          ],
        }
      : {};

    const [list, total] = await Promise.all([
      fastify.prisma.sysJob.findMany({ where, orderBy: { id: 'desc' }, skip, take: pageSize }),
      fastify.prisma.sysJob.count({ where }),
    ]);

    return success({ list, total, page, pageSize, taskTargets: listTaskTargets() });
  });

  fastify.post<{ Body: JobSaveBody }>('/api/system/jobs', {
    schema: { body: jobSaveBodySchema },
  }, async (request) => {
    validateRequiredFields(request, [
      { key: 'name', label: '任务名' },
      { key: 'invokeTarget', label: '调用目标' },
      { key: 'cronExpression', label: 'Cron表达式' },
    ], '新增任务', {}, ['name', 'group', 'invokeTarget', 'cronExpression', 'status', 'remark']);

    const job = await fastify.prisma.sysJob.create({
      data: {
        name: request.body.name,
        group: request.body.group || 'DEFAULT',
        invokeTarget: request.body.invokeTarget,
        cronExpression: request.body.cronExpression,
        status: Number(request.body.status ?? 0),
        remark: request.body.remark,
      },
    });

    await getSchedulerService().syncJob(job);
    return success(job);
  });

  fastify.put<{ Params: { id: string }; Body: JobSaveBody }>('/api/system/jobs/:id', {
    schema: { body: jobSaveBodySchema },
  }, async (request) => {
    validateRequiredFields(request, [
      { key: 'name', label: '任务名' },
      { key: 'invokeTarget', label: '调用目标' },
      { key: 'cronExpression', label: 'Cron表达式' },
    ], '更新任务', { jobId: Number(request.params.id) }, ['name', 'group', 'invokeTarget', 'cronExpression', 'status', 'remark']);

    const job = await fastify.prisma.sysJob.update({
      where: { id: Number(request.params.id) },
      data: {
        name: request.body.name,
        group: request.body.group || 'DEFAULT',
        invokeTarget: request.body.invokeTarget,
        cronExpression: request.body.cronExpression,
        status: Number(request.body.status ?? 0),
        remark: request.body.remark,
      },
    });

    await getSchedulerService().syncJob(job);
    return success(job);
  });

  fastify.patch('/api/system/jobs/:id/status', async (request: FastifyRequest<{ Params: { id: string }; Body: { status: number } }>) => {
    const job = await fastify.prisma.sysJob.update({
      where: { id: Number(request.params.id) },
      data: { status: Number(request.body.status) },
    });

    await getSchedulerService().syncJob(job);
    return success(job);
  });

  fastify.post('/api/system/jobs/:id/run', async (request: FastifyRequest<{ Params: { id: string } }>) => {
    await getSchedulerService().executeJob(Number(request.params.id));
    return success(true);
  });

  fastify.get<{ Params: { id: string }; Querystring: PageQuery }>('/api/system/jobs/:id/logs', async (request) => {
    const { page, pageSize, skip } = parsePage(request.query);
    const where = { module: `JOB#${Number(request.params.id)}` };

    const [list, total] = await Promise.all([
      fastify.prisma.sysLog.findMany({ where, orderBy: { id: 'desc' }, skip, take: pageSize }),
      fastify.prisma.sysLog.count({ where }),
    ]);

    return success({ list, total, page, pageSize });
  });

  fastify.delete('/api/system/jobs/:id', async (request: FastifyRequest<{ Params: { id: string } }>) => {
    const id = Number(request.params.id);
    await fastify.prisma.sysJob.delete({ where: { id } });
    await getSchedulerService().removeJob(id);
    return success(true);
  });
};
