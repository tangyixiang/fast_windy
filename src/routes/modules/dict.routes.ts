import { FastifyPluginAsync, FastifyRequest } from 'fastify';
import { success } from '../../utils/response';
import { parsePage, type PageQuery } from '../utils/common';
import { booleanLikeSchema, integerLikeSchema, nonEmptyStringSchema, numberLikeSchema } from '../utils/schema';
import { validateRequiredFields } from '../utils/validator';

type DictTypeSaveBody = {
  name: string;
  type: string;
  status?: number | string;
  remark?: string;
};

type DictDataSaveBody = {
  dictTypeId: number | string;
  label: string;
  value: string;
  sort?: number | string;
  listClass?: string;
  isDefault?: boolean | string | number;
  status?: number | string;
};

const dictTypeSaveBodySchema = {
  type: 'object',
  additionalProperties: false,
  required: ['name', 'type'],
  properties: {
    name: nonEmptyStringSchema,
    type: nonEmptyStringSchema,
    status: integerLikeSchema,
    remark: { type: 'string' },
  },
} as const;

const dictDataSaveBodySchema = {
  type: 'object',
  additionalProperties: false,
  required: ['dictTypeId', 'label', 'value'],
  properties: {
    dictTypeId: integerLikeSchema,
    label: nonEmptyStringSchema,
    value: nonEmptyStringSchema,
    sort: numberLikeSchema,
    listClass: { type: 'string' },
    isDefault: booleanLikeSchema,
    status: integerLikeSchema,
  },
} as const;

export const dictRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get('/api/system/dict/all', async () => {
    const cacheKey = 'cache:dict:all';
    if (fastify.redis) {
      const cached = await fastify.redis.get(cacheKey);
      if (cached) {
        return success(JSON.parse(cached));
      }
    }

    const types = await fastify.prisma.dictType.findMany({ where: { status: 0 } });
    const typeIds = types.map((v: { id: number }) => v.id);
    const data = await fastify.prisma.dictData.findMany({ where: { dictTypeId: { in: typeIds }, status: 0 }, orderBy: { sort: 'asc' } });
    const map: Record<string, any[]> = {};
    for (const item of types as Array<{ id: number; type: string }>) {
      map[item.type] = data.filter((d: { dictTypeId: number }) => d.dictTypeId === item.id);
    }

    if (fastify.redis) {
      await fastify.redis.set(cacheKey, JSON.stringify(map), 'EX', 300);
    }

    return success(map);
  });

  fastify.get<{ Querystring: PageQuery }>('/api/system/dict/types', async (request) => {
    const { page, pageSize, skip } = parsePage(request.query);
    const keyword = request.query.keyword?.trim();
    const where: any = keyword ? { OR: [{ name: { contains: keyword } }, { type: { contains: keyword } }] } : {};

    const [list, total] = await Promise.all([
      fastify.prisma.dictType.findMany({ where, orderBy: { id: 'desc' }, skip, take: pageSize }),
      fastify.prisma.dictType.count({ where }),
    ]);

    return success({ list, total, page, pageSize });
  });

  fastify.post<{ Body: DictTypeSaveBody }>('/api/system/dict/types', {
    schema: { body: dictTypeSaveBodySchema },
  }, async (request) => {
    validateRequiredFields(request, [
      { key: 'name', label: '字典名称' },
      { key: 'type', label: '字典类型' },
    ], '新增字典类型', {}, ['name', 'type', 'status', 'remark']);

    const created = await fastify.prisma.dictType.create({
      data: {
        name: request.body.name,
        type: request.body.type,
        status: Number(request.body.status ?? 0),
        remark: request.body.remark,
      },
    });
    await fastify.redis?.del('cache:dict:all');
    return success(created);
  });

  fastify.put<{ Params: { id: string }; Body: DictTypeSaveBody }>('/api/system/dict/types/:id', {
    schema: { body: dictTypeSaveBodySchema },
  }, async (request) => {
    validateRequiredFields(request, [
      { key: 'name', label: '字典名称' },
      { key: 'type', label: '字典类型' },
    ], '更新字典类型', { dictTypeId: Number(request.params.id) }, ['name', 'type', 'status', 'remark']);

    const updated = await fastify.prisma.dictType.update({
      where: { id: Number(request.params.id) },
      data: {
        name: request.body.name,
        type: request.body.type,
        status: Number(request.body.status ?? 0),
        remark: request.body.remark,
      },
    });
    await fastify.redis?.del('cache:dict:all');
    return success(updated);
  });

  fastify.delete('/api/system/dict/types/:id', async (request: FastifyRequest<{ Params: { id: string } }>) => {
    await fastify.prisma.dictType.delete({ where: { id: Number(request.params.id) } });
    await fastify.redis?.del('cache:dict:all');
    return success(true);
  });

  fastify.get<{ Querystring: PageQuery }>('/api/system/dict/data', async (request) => {
    const { page, pageSize, skip } = parsePage(request.query);
    const dictTypeId = request.query.dictTypeId ? Number(request.query.dictTypeId) : undefined;
    const where: any = {
      ...(dictTypeId ? { dictTypeId } : {}),
      ...(request.query.status !== undefined && request.query.status !== '' ? { status: Number(request.query.status) } : {}),
    };

    const [list, total] = await Promise.all([
      fastify.prisma.dictData.findMany({ where, include: { dictType: true }, orderBy: { sort: 'asc' }, skip, take: pageSize }),
      fastify.prisma.dictData.count({ where }),
    ]);

    return success({ list, total, page, pageSize });
  });

  fastify.post<{ Body: DictDataSaveBody }>('/api/system/dict/data', {
    schema: { body: dictDataSaveBodySchema },
  }, async (request) => {
    validateRequiredFields(request, [
      { key: 'dictTypeId', label: '字典类型' },
      { key: 'label', label: '标签' },
      { key: 'value', label: '值' },
    ], '新增字典数据', {}, ['dictTypeId', 'label', 'value', 'sort', 'listClass', 'isDefault', 'status']);

    const created = await fastify.prisma.dictData.create({
      data: {
        dictTypeId: Number(request.body.dictTypeId),
        label: request.body.label,
        value: request.body.value,
        sort: Number(request.body.sort ?? 0),
        listClass: request.body.listClass,
        isDefault: Boolean(request.body.isDefault),
        status: Number(request.body.status ?? 0),
      },
    });
    await fastify.redis?.del('cache:dict:all');
    return success(created);
  });

  fastify.put<{ Params: { id: string }; Body: DictDataSaveBody }>('/api/system/dict/data/:id', {
    schema: { body: dictDataSaveBodySchema },
  }, async (request) => {
    validateRequiredFields(request, [
      { key: 'dictTypeId', label: '字典类型' },
      { key: 'label', label: '标签' },
      { key: 'value', label: '值' },
    ], '更新字典数据', { dictDataId: Number(request.params.id) }, ['dictTypeId', 'label', 'value', 'sort', 'listClass', 'isDefault', 'status']);

    const updated = await fastify.prisma.dictData.update({
      where: { id: Number(request.params.id) },
      data: {
        dictTypeId: Number(request.body.dictTypeId),
        label: request.body.label,
        value: request.body.value,
        sort: Number(request.body.sort ?? 0),
        listClass: request.body.listClass,
        isDefault: Boolean(request.body.isDefault),
        status: Number(request.body.status ?? 0),
      },
    });
    await fastify.redis?.del('cache:dict:all');
    return success(updated);
  });

  fastify.delete('/api/system/dict/data/:id', async (request: FastifyRequest<{ Params: { id: string } }>) => {
    await fastify.prisma.dictData.delete({ where: { id: Number(request.params.id) } });
    await fastify.redis?.del('cache:dict:all');
    return success(true);
  });
};
