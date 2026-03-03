// @ts-nocheck
import { FastifyPluginAsync } from 'fastify';
import { success } from '../../utils/response';
import { parsePage, type PageQuery } from '../utils/common';

export const logRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get<{ Querystring: PageQuery }>('/api/system/logs/operate', async (request) => {
    const { page, pageSize, skip } = parsePage(request.query);
    const keyword = request.query.keyword?.trim();

    const where: any = keyword
      ? {
          OR: [{ username: { contains: keyword } }, { path: { contains: keyword } }, { module: { contains: keyword } }],
        }
      : {};

    const [list, total] = await Promise.all([
      fastify.prisma.sysLog.findMany({ where, orderBy: { id: 'desc' }, skip, take: pageSize }),
      fastify.prisma.sysLog.count({ where }),
    ]);

    return success({ list, total, page, pageSize });
  });

  fastify.get<{ Querystring: PageQuery }>('/api/system/logs/login', async (request) => {
    const { page, pageSize, skip } = parsePage(request.query);
    const keyword = request.query.keyword?.trim();

    const where: any = keyword
      ? {
          OR: [{ username: { contains: keyword } }, { ip: { contains: keyword } }],
        }
      : {};

    const [list, total] = await Promise.all([
      fastify.prisma.loginLog.findMany({ where, orderBy: { id: 'desc' }, skip, take: pageSize }),
      fastify.prisma.loginLog.count({ where }),
    ]);

    return success({ list, total, page, pageSize });
  });
};
