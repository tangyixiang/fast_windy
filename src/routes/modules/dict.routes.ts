// @ts-nocheck
import { FastifyPluginAsync, FastifyRequest } from 'fastify';
import { success } from '../../utils/response';
import { parsePage, type PageQuery } from '../utils/common';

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
    const typeIds = types.map((v) => v.id);
    const data = await fastify.prisma.dictData.findMany({ where: { dictTypeId: { in: typeIds }, status: 0 }, orderBy: { sort: 'asc' } });
    const map: Record<string, any[]> = {};
    for (const item of types) {
      map[item.type] = data.filter((d) => d.dictTypeId === item.id);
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

  fastify.post('/api/system/dict/types', async (request: FastifyRequest<{ Body: any }>) => {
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

  fastify.put('/api/system/dict/types/:id', async (request: FastifyRequest<{ Params: { id: string }; Body: any }>) => {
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

  fastify.post('/api/system/dict/data', async (request: FastifyRequest<{ Body: any }>) => {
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

  fastify.put('/api/system/dict/data/:id', async (request: FastifyRequest<{ Params: { id: string }; Body: any }>) => {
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
