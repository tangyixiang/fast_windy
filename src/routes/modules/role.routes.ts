// @ts-nocheck
import { FastifyPluginAsync, FastifyRequest } from 'fastify';
import { success } from '../../utils/response';
import { parsePage, type PageQuery } from '../utils/common';

const getRoleScopeMap = async (fastify: any, roleIds: number[]) => {
  const keys = roleIds.map((id) => `role:dataScope:${id}`);
  const rows = await fastify.prisma.config.findMany({ where: { key: { in: keys } } });
  const map = new Map<number, number>();
  for (const row of rows) {
    const roleId = Number(row.key.split(':').pop());
    map.set(roleId, Number(row.value || 3));
  }
  return map;
};

export const roleRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get('/api/system/permissions', async () => {
    return success(await fastify.prisma.permission.findMany({ orderBy: { id: 'asc' } }));
  });

  fastify.get<{ Querystring: PageQuery }>('/api/system/roles', async (request) => {
    const { page, pageSize, skip } = parsePage(request.query);
    const keyword = request.query.keyword?.trim();

    const where: any = keyword ? { OR: [{ name: { contains: keyword } }, { code: { contains: keyword } }] } : {};

    const [list, total] = await Promise.all([
      fastify.prisma.role.findMany({
        where,
        include: { permissions: true, menus: true },
        orderBy: { sort: 'asc' },
        skip,
        take: pageSize,
      }),
      fastify.prisma.role.count({ where }),
    ]);

    const scopeMap = await getRoleScopeMap(fastify, list.map((v: any) => v.id));
    const rows = list.map((item: any) => ({
      ...item,
      dataScope: scopeMap.get(item.id) || (item.code === 'ADMIN' ? 1 : 3),
    }));

    return success({ list: rows, total, page, pageSize });
  });

  fastify.post('/api/system/roles', async (request: FastifyRequest<{ Body: any }>) => {
    const role = await fastify.prisma.role.create({
      data: {
        name: request.body.name,
        code: request.body.code,
        sort: Number(request.body.sort ?? 0),
        status: Number(request.body.status ?? 0),
      },
    });

    await fastify.prisma.config.upsert({
      where: { key: `role:dataScope:${role.id}` },
      update: { value: String(request.body.dataScope ?? 3), name: `角色${role.id}数据范围` },
      create: {
        name: `角色${role.id}数据范围`,
        key: `role:dataScope:${role.id}`,
        value: String(request.body.dataScope ?? 3),
        type: 1,
      },
    });

    return success(role);
  });

  fastify.put('/api/system/roles/:id', async (request: FastifyRequest<{ Params: { id: string }; Body: any }>) => {
    const roleId = Number(request.params.id);
    const role = await fastify.prisma.role.update({
      where: { id: roleId },
      data: {
        name: request.body.name,
        code: request.body.code,
        sort: Number(request.body.sort ?? 0),
        status: Number(request.body.status ?? 0),
      },
    });

    if (request.body.dataScope !== undefined) {
      await fastify.prisma.config.upsert({
        where: { key: `role:dataScope:${roleId}` },
        update: { value: String(request.body.dataScope) },
        create: {
          name: `角色${roleId}数据范围`,
          key: `role:dataScope:${roleId}`,
          value: String(request.body.dataScope),
          type: 1,
        },
      });
    }

    return success(role);
  });

  fastify.patch('/api/system/roles/:id/menus', async (request: FastifyRequest<{ Params: { id: string }; Body: { menuIds: number[]; permissionIds: number[] } }>) => {
    const roleId = Number(request.params.id);
    const role = await fastify.prisma.role.update({
      where: { id: roleId },
      data: {
        menus: { set: (request.body.menuIds || []).map((id) => ({ id: Number(id) })) },
        permissions: { set: (request.body.permissionIds || []).map((id) => ({ id: Number(id) })) },
      },
      include: { menus: true, permissions: true },
    });
    return success(role);
  });

  fastify.patch('/api/system/roles/:id/data-scope', async (request: FastifyRequest<{ Params: { id: string }; Body: { dataScope: number; deptIds?: number[] } }>) => {
    const roleId = Number(request.params.id);
    await fastify.prisma.config.upsert({
      where: { key: `role:dataScope:${roleId}` },
      update: { value: String(request.body.dataScope) },
      create: {
        name: `角色${roleId}数据范围`,
        key: `role:dataScope:${roleId}`,
        value: String(request.body.dataScope),
        type: 1,
      },
    });

    if (request.body.deptIds) {
      await fastify.prisma.config.upsert({
        where: { key: `role:dataScopeDepts:${roleId}` },
        update: { value: request.body.deptIds.join(',') },
        create: {
          name: `角色${roleId}自定义部门`,
          key: `role:dataScopeDepts:${roleId}`,
          value: request.body.deptIds.join(','),
          type: 1,
        },
      });
    }

    return success(true);
  });

  fastify.delete('/api/system/roles/:id', async (request: FastifyRequest<{ Params: { id: string } }>) => {
    const roleId = Number(request.params.id);
    await fastify.prisma.role.delete({ where: { id: roleId } });
    return success(true);
  });
};
