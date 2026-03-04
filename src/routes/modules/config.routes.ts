import { FastifyPluginAsync, FastifyRequest } from 'fastify';
import { success } from '../../utils/response';
import { parsePage, type PageQuery } from '../utils/common';
import { integerLikeSchema, nonEmptyStringSchema } from '../utils/schema';
import { validateRequiredFields } from '../utils/validator';

type ConfigSaveBody = {
  name: string;
  key: string;
  value: string;
  type?: number | string;
  remark?: string;
};

const configSaveBodySchema = {
  type: 'object',
  additionalProperties: false,
  required: ['name', 'key', 'value'],
  properties: {
    name: nonEmptyStringSchema,
    key: nonEmptyStringSchema,
    value: nonEmptyStringSchema,
    type: integerLikeSchema,
    remark: { type: 'string' },
  },
} as const;

export const configRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get<{ Querystring: PageQuery }>('/api/system/configs', async (request) => {
    const { page, pageSize, skip } = parsePage(request.query);
    const keyword = request.query.keyword?.trim();
    const where: any = keyword ? { OR: [{ name: { contains: keyword } }, { key: { contains: keyword } }] } : {};

    const [list, total] = await Promise.all([
      fastify.prisma.config.findMany({ where, orderBy: { id: 'desc' }, skip, take: pageSize }),
      fastify.prisma.config.count({ where }),
    ]);

    return success({ list, total, page, pageSize });
  });

  fastify.post<{ Body: ConfigSaveBody }>('/api/system/configs', {
    schema: { body: configSaveBodySchema },
  }, async (request) => {
    validateRequiredFields(request, [
      { key: 'name', label: '参数名' },
      { key: 'key', label: '参数键' },
      { key: 'value', label: '参数值' },
    ], '新增参数', {}, ['name', 'key', 'value', 'type', 'remark']);

    return success(await fastify.prisma.config.create({ data: request.body }));
  });

  fastify.put<{ Params: { id: string }; Body: ConfigSaveBody }>('/api/system/configs/:id', {
    schema: { body: configSaveBodySchema },
  }, async (request) => {
    validateRequiredFields(request, [
      { key: 'name', label: '参数名' },
      { key: 'key', label: '参数键' },
      { key: 'value', label: '参数值' },
    ], '更新参数', { configId: Number(request.params.id) }, ['name', 'key', 'value', 'type', 'remark']);

    return success(await fastify.prisma.config.update({ where: { id: Number(request.params.id) }, data: request.body }));
  });

  fastify.delete('/api/system/configs/:id', async (request: FastifyRequest<{ Params: { id: string } }>) => {
    await fastify.prisma.config.delete({ where: { id: Number(request.params.id) } });
    return success(true);
  });
};
