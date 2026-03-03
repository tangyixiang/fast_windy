// @ts-nocheck
import { FastifyPluginAsync, FastifyRequest } from 'fastify';
import { success } from '../../utils/response';
import { parsePage, type PageQuery } from '../utils/common';

export const noticeRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get<{ Querystring: PageQuery }>('/api/system/notices', async (request) => {
    const { page, pageSize, skip } = parsePage(request.query);
    const where: any = {
      ...(request.query.type !== undefined && request.query.type !== '' ? { type: Number(request.query.type) } : {}),
      ...(request.query.status !== undefined && request.query.status !== '' ? { status: Number(request.query.status) } : {}),
      ...(request.query.keyword ? { title: { contains: request.query.keyword } } : {}),
    };

    const [list, total] = await Promise.all([
      fastify.prisma.notice.findMany({ where, orderBy: { id: 'desc' }, skip, take: pageSize }),
      fastify.prisma.notice.count({ where }),
    ]);

    return success({ list, total, page, pageSize });
  });

  fastify.post('/api/system/notices', async (request: FastifyRequest<{ Body: any }>) => {
    return success(
      await fastify.prisma.notice.create({
        data: {
          title: request.body.title,
          content: request.body.content,
          type: Number(request.body.type ?? 0),
          status: Number(request.body.status ?? 0), // 0草稿 1发布
        },
      }),
    );
  });

  fastify.put('/api/system/notices/:id', async (request: FastifyRequest<{ Params: { id: string }; Body: any }>) => {
    return success(
      await fastify.prisma.notice.update({
        where: { id: Number(request.params.id) },
        data: {
          title: request.body.title,
          content: request.body.content,
          type: Number(request.body.type ?? 0),
          status: Number(request.body.status ?? 0),
        },
      }),
    );
  });

  fastify.patch('/api/system/notices/:id/status', async (request: FastifyRequest<{ Params: { id: string }; Body: { status: number } }>) => {
    return success(
      await fastify.prisma.notice.update({
        where: { id: Number(request.params.id) },
        data: { status: Number(request.body.status) },
      }),
    );
  });

  fastify.delete('/api/system/notices/:id', async (request: FastifyRequest<{ Params: { id: string } }>) => {
    await fastify.prisma.notice.delete({ where: { id: Number(request.params.id) } });
    return success(true);
  });
};
