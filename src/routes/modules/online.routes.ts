// @ts-nocheck
import { FastifyPluginAsync, FastifyRequest } from 'fastify';
import { success } from '../../utils/response';
import { parsePage, type PageQuery } from '../utils/common';
import { sessionStore } from '../../services/session-store';

export const onlineRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get<{ Querystring: PageQuery }>('/api/system/online-users', async (request) => {
    const { page, pageSize } = parsePage(request.query);
    const all = await sessionStore.list(request.query.keyword || '');
    const start = (page - 1) * pageSize;
    const rows = all.slice(start, start + pageSize);
    return success({ list: rows, total: all.length, page, pageSize });
  });

  fastify.delete('/api/system/online-users/:token', async (request: FastifyRequest<{ Params: { token: string } }>) => {
    await sessionStore.invalidate(request.params.token);
    return success(true);
  });
};
