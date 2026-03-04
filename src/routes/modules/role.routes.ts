import { FastifyPluginAsync, FastifyRequest } from 'fastify';
import type { Prisma } from '@prisma/client';
import { error, success } from '../../utils/response';
import { parsePage, type PageQuery } from '../utils/common';
import { integerLikeSchema, nonEmptyStringSchema, numberLikeSchema } from '../utils/schema';
import { validateRequiredFields } from '../utils/validator';

type RoleSaveBody = {
  name: string;
  code: string;
  sort?: number | string;
  status?: number | string;
  dataScope?: number | string;
};

const roleSaveBodySchema = {
  type: 'object',
  additionalProperties: false,
  required: ['name', 'code'],
  properties: {
    name: nonEmptyStringSchema,
    code: nonEmptyStringSchema,
    sort: numberLikeSchema,
    status: integerLikeSchema,
    dataScope: integerLikeSchema,
  },
} as const;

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
        include: {
          rolePermissions: { include: { permission: true } },
          roleMenus: { include: { menu: true } },
        },
        orderBy: { sort: 'asc' },
        skip,
        take: pageSize,
      }),
      fastify.prisma.role.count({ where }),
    ]);

    const rows = list.map((item: any) => ({
      ...item,
      permissions: item.rolePermissions.map((v: any) => v.permission),
      menus: item.roleMenus.map((v: any) => v.menu),
      dataScope: item.dataScope,
    }));

    return success({ list: rows, total, page, pageSize });
  });

  fastify.post<{ Body: RoleSaveBody }>('/api/system/roles', {
    schema: { body: roleSaveBodySchema },
  }, async (request) => {
    validateRequiredFields(request, [
      { key: 'name', label: '角色名称' },
      { key: 'code', label: '角色编码' },
    ], '新增角色', {}, ['name', 'code', 'sort', 'status', 'dataScope']);

    const role = await fastify.prisma.role.create({
      data: {
        name: request.body.name,
        code: request.body.code,
        sort: Number(request.body.sort ?? 0),
        status: Number(request.body.status ?? 0),
        dataScope: Number(request.body.dataScope ?? 3),
      },
    });

    return success(role);
  });

  fastify.put<{ Params: { id: string }; Body: RoleSaveBody }>('/api/system/roles/:id', {
    schema: { body: roleSaveBodySchema },
  }, async (request) => {
    validateRequiredFields(request, [
      { key: 'name', label: '角色名称' },
      { key: 'code', label: '角色编码' },
    ], '更新角色', { roleId: Number(request.params.id) }, ['name', 'code', 'sort', 'status', 'dataScope']);

    const roleId = Number(request.params.id);
    const role = await fastify.prisma.role.update({
      where: { id: roleId },
      data: {
        name: request.body.name,
        code: request.body.code,
        sort: Number(request.body.sort ?? 0),
        status: Number(request.body.status ?? 0),
        ...(request.body.dataScope !== undefined
          ? { dataScope: Number(request.body.dataScope) }
          : {}),
      },
    });

    return success(role);
  });

  fastify.patch('/api/system/roles/:id/menus', async (request: FastifyRequest<{ Params: { id: string }; Body: { menuIds: number[]; permissionIds: number[] } }>) => {
    const roleId = Number(request.params.id);
    const role = await fastify.prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const menuIds = (request.body.menuIds || []).map((id) => Number(id));
      const permissionIds = (request.body.permissionIds || []).map((id) => Number(id));
      await tx.roleMenu.deleteMany({ where: { roleId } });
      await tx.rolePermission.deleteMany({ where: { roleId } });
      if (menuIds.length) {
        await tx.roleMenu.createMany({
          data: menuIds.map((menuId) => ({ roleId, menuId })),
          skipDuplicates: true,
        });
      }
      if (permissionIds.length) {
        await tx.rolePermission.createMany({
          data: permissionIds.map((permissionId) => ({ roleId, permissionId })),
          skipDuplicates: true,
        });
      }
      return tx.role.findUnique({
        where: { id: roleId },
        include: {
          roleMenus: { include: { menu: true } },
          rolePermissions: { include: { permission: true } },
        },
      });
    });
    return success(
      role
        ? {
            ...role,
            menus: role.roleMenus.map((v: any) => v.menu),
            permissions: role.rolePermissions.map((v: any) => v.permission),
          }
        : null
    );
  });

  fastify.patch('/api/system/roles/:id/data-scope', async (request: FastifyRequest<{ Params: { id: string }; Body: { dataScope?: number; deptIds?: number[] } }>) => {
    const roleId = Number(request.params.id);
    const dataScope = request.body.dataScope;
    await fastify.prisma.role.update({
      where: { id: roleId },
      data: { dataScope: Number(dataScope) },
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
