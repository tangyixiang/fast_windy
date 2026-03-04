import { FastifyPluginAsync, FastifyRequest } from 'fastify';
import { error, success } from '../../utils/response';
import { buildTree } from '../utils/common';
import { booleanLikeSchema, integerLikeSchema, nonEmptyStringSchema, numberLikeSchema } from '../utils/schema';
import { validateRequiredFields } from '../utils/validator';

type MenuSaveBody = {
  parentId?: number | string;
  name: string;
  path?: string;
  component?: string;
  perms?: string;
  icon?: string;
  sort?: number | string;
  type?: number | string;
  isHidden?: boolean | string | number;
};

const menuSaveBodySchema = {
  type: 'object',
  additionalProperties: false,
  required: ['name'],
  properties: {
    parentId: integerLikeSchema,
    name: nonEmptyStringSchema,
    path: { type: 'string' },
    component: { type: 'string' },
    perms: { type: 'string' },
    icon: { type: 'string' },
    sort: numberLikeSchema,
    type: integerLikeSchema,
    isHidden: booleanLikeSchema,
  },
} as const;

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
    return success(
      buildTree(
        list.map((item: { parentId: number | null } & Record<string, unknown>) => ({
          ...item,
          parentId: item.parentId ?? null,
        })),
      ),
    );
  });

  fastify.post<{ Body: MenuSaveBody }>('/api/system/menus', {
    schema: { body: menuSaveBodySchema },
  }, async (request) => {
    validateRequiredFields(request, [{ key: 'name', label: '名称' }], '新增菜单', {}, ['parentId', 'name', 'path', 'component', 'perms', 'icon', 'sort', 'type', 'isHidden']);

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

  fastify.put<{ Params: { id: string }; Body: MenuSaveBody }>('/api/system/menus/:id', {
    schema: { body: menuSaveBodySchema },
  }, async (request) => {
    validateRequiredFields(request, [{ key: 'name', label: '名称' }], '更新菜单', {
      menuId: Number(request.params.id),
    }, ['parentId', 'name', 'path', 'component', 'perms', 'icon', 'sort', 'type', 'isHidden']);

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
