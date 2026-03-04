import { FastifyPluginAsync, FastifyRequest } from 'fastify';
import { success } from '../../utils/response';
import { parsePage, type PageQuery } from '../utils/common';
import { integerLikeSchema, nonEmptyStringSchema } from '../utils/schema';
import { validateRequiredFields } from '../utils/validator';

type NoticeSaveBody = {
  title: string;
  content: string;
  type?: number | string;
  status?: number | string;
};

const noticeSaveBodySchema = {
  type: 'object',
  additionalProperties: false,
  required: ['title', 'content'],
  properties: {
    title: nonEmptyStringSchema,
    content: nonEmptyStringSchema,
    type: integerLikeSchema,
    status: integerLikeSchema,
  },
} as const;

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

  fastify.post<{ Body: NoticeSaveBody }>('/api/system/notices', {
    schema: { body: noticeSaveBodySchema },
  }, async (request) => {
    validateRequiredFields(request, [
      { key: 'title', label: '标题' },
      { key: 'content', label: '内容' },
    ], '新增通知公告', {}, ['title', 'content', 'type', 'status']);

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

  fastify.put<{ Params: { id: string }; Body: NoticeSaveBody }>('/api/system/notices/:id', {
    schema: { body: noticeSaveBodySchema },
  }, async (request) => {
    validateRequiredFields(request, [
      { key: 'title', label: '标题' },
      { key: 'content', label: '内容' },
    ], '更新通知公告', { noticeId: Number(request.params.id) }, ['title', 'content', 'type', 'status']);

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
