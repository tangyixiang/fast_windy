// @ts-nocheck
import { FastifyPluginAsync, FastifyRequest } from 'fastify';
import { error, success } from '../../utils/response';
import { buildTree } from '../utils/common';

export const menuRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get('/api/menus', async (request) => {
    const user = request.user as any;
    const roleId = user.roleId;
    const menus = await fastify.prisma.menu.findMany({
      where: { roleMenus: { some: { roleId: roleId } } },
      orderBy: { sort: 'asc' },
    });
    return success(menus);
  });

  fastify.get('/api/system/menus/tree', async () => {
    const list = await fastify.prisma.menu.findMany({ orderBy: { sort: 'asc' } });
    return success(buildTree(list.map((item) => ({ ...item, parentId: item.parentId ?? null }))));
  });

  fastify.post('/api/system/menus', async (request: FastifyRequest<{ Body: any }>) => {
    return success(
      await fastify.prisma.menu.create({
        data: {
          parentId: request.body.parentId ? Number(request.body.parentId) : null,
          name: request.body.name,
          path: request.body.path,
          component: request.body.component,
          perms: request.body.perms,
          icon: request.body.icon,
          sort: Number(request.body.sort ?? 0),
          type: Number(request.body.type ?? 0),
          isHidden: Boolean(request.body.isHidden),
        },
      }),
    );
  });

  fastify.put('/api/system/menus/:id', async (request: FastifyRequest<{ Params: { id: string }; Body: any }>) => {
    return success(
      await fastify.prisma.menu.update({
        where: { id: Number(request.params.id) },
        data: {
          parentId: request.body.parentId ? Number(request.body.parentId) : null,
          name: request.body.name,
          path: request.body.path,
          component: request.body.component,
          perms: request.body.perms,
          icon: request.body.icon,
          sort: Number(request.body.sort ?? 0),
          type: Number(request.body.type ?? 0),
          isHidden: Boolean(request.body.isHidden),
        },
      }),
    );
  });

  fastify.delete('/api/system/menus/:id', async (request: FastifyRequest<{ Params: { id: string } }>) => {
    const id = Number(request.params.id);
    const child = await fastify.prisma.menu.count({ where: { parentId: id } });
    if (child > 0) {
      return error('请先删除子菜单', 400);
    }
    await fastify.prisma.menu.delete({ where: { id } });
    return success(true);
  });
};
