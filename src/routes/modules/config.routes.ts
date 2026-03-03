// @ts-nocheck
import { FastifyPluginAsync, FastifyRequest } from 'fastify';
import { success } from '../../utils/response';
import { parsePage, type PageQuery } from '../utils/common';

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

  fastify.post('/api/system/configs', async (request: FastifyRequest<{ Body: any }>) => {
    return success(await fastify.prisma.config.create({ data: request.body }));
  });

  fastify.put('/api/system/configs/:id', async (request: FastifyRequest<{ Params: { id: string }; Body: any }>) => {
    return success(await fastify.prisma.config.update({ where: { id: Number(request.params.id) }, data: request.body }));
  });

  fastify.delete('/api/system/configs/:id', async (request: FastifyRequest<{ Params: { id: string } }>) => {
    await fastify.prisma.config.delete({ where: { id: Number(request.params.id) } });
    return success(true);
  });
};
