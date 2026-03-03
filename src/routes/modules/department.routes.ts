// @ts-nocheck
import { FastifyPluginAsync, FastifyRequest } from 'fastify';
import { error, success } from '../../utils/response';
import { buildTree } from '../utils/common';

export const departmentRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get('/api/system/departments/tree', async () => {
    const list = await fastify.prisma.department.findMany({ orderBy: { sort: 'asc' } });
    return success(buildTree(list.map((item) => ({ ...item, parentId: item.parentId ?? null }))));
  });

  fastify.post('/api/system/departments', async (request: FastifyRequest<{ Body: any }>) => {
    const body = request.body;
    const dept = await fastify.prisma.department.create({
      data: {
        name: body.name,
        parentId: body.parentId ? Number(body.parentId) : null,
        sort: Number(body.sort ?? 0),
        leader: body.leader,
        phone: body.phone,
        email: body.email,
        status: Number(body.status ?? 0),
      },
    });
    return success(dept);
  });

  fastify.put('/api/system/departments/:id', async (request: FastifyRequest<{ Params: { id: string }; Body: any }>) => {
    const dept = await fastify.prisma.department.update({
      where: { id: Number(request.params.id) },
      data: {
        name: request.body.name,
        parentId: request.body.parentId ? Number(request.body.parentId) : null,
        sort: Number(request.body.sort ?? 0),
        leader: request.body.leader,
        phone: request.body.phone,
        email: request.body.email,
        status: Number(request.body.status ?? 0),
      },
    });
    return success(dept);
  });

  fastify.delete('/api/system/departments/:id', async (request: FastifyRequest<{ Params: { id: string } }>) => {
    const id = Number(request.params.id);
    const childCount = await fastify.prisma.department.count({ where: { parentId: id } });
    if (childCount > 0) {
      return error('请先删除子部门', 400);
    }
    await fastify.prisma.department.delete({ where: { id } });
    return success(true);
  });
};
