// @ts-nocheck
import { FastifyPluginAsync, FastifyRequest } from 'fastify';
import { success } from '../../utils/response';
import { parsePage, type PageQuery } from '../utils/common';

export const postRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get<{ Querystring: PageQuery }>('/api/system/posts', async (request) => {
    const { page, pageSize, skip } = parsePage(request.query);
    const keyword = request.query.keyword?.trim();
    const where: any = {
      ...(request.query.status !== undefined && request.query.status !== '' ? { status: Number(request.query.status) } : {}),
      ...(keyword ? { OR: [{ code: { contains: keyword } }, { name: { contains: keyword } }] } : {}),
    };

    const [list, total] = await Promise.all([
      fastify.prisma.post.findMany({ where, orderBy: { sort: 'asc' }, skip, take: pageSize }),
      fastify.prisma.post.count({ where }),
    ]);
    return success({ list, total, page, pageSize });
  });

  fastify.post('/api/system/posts', async (request: FastifyRequest<{ Body: any }>) => {
    return success(
      await fastify.prisma.post.create({
        data: {
          code: request.body.code,
          name: request.body.name,
          sort: Number(request.body.sort ?? 0),
          status: Number(request.body.status ?? 0),
        },
      }),
    );
  });

  fastify.put('/api/system/posts/:id', async (request: FastifyRequest<{ Params: { id: string }; Body: any }>) => {
    return success(
      await fastify.prisma.post.update({
        where: { id: Number(request.params.id) },
        data: {
          code: request.body.code,
          name: request.body.name,
          sort: Number(request.body.sort ?? 0),
          status: Number(request.body.status ?? 0),
        },
      }),
    );
  });

  fastify.patch('/api/system/posts/:id/status', async (request: FastifyRequest<{ Params: { id: string }; Body: { status: number } }>) => {
    return success(
      await fastify.prisma.post.update({
        where: { id: Number(request.params.id) },
        data: { status: Number(request.body.status) },
      }),
    );
  });

  fastify.delete('/api/system/posts/:id', async (request: FastifyRequest<{ Params: { id: string } }>) => {
    await fastify.prisma.post.delete({ where: { id: Number(request.params.id) } });
    return success(true);
  });
};
