import { FastifyPluginAsync, FastifyRequest } from 'fastify';
import { error, success } from '../../utils/response';
import { buildTree } from '../utils/common';
import { integerLikeSchema, nonEmptyStringSchema, numberLikeSchema } from '../utils/schema';
import { validateRequiredFields } from '../utils/validator';

type DepartmentSaveBody = {
  name: string;
  parentId?: number | string;
  sort?: number | string;
  leader?: string;
  phone?: string;
  email?: string;
  status?: number | string;
};

const departmentSaveBodySchema = {
  type: 'object',
  additionalProperties: false,
  required: ['name'],
  properties: {
    name: nonEmptyStringSchema,
    parentId: integerLikeSchema,
    sort: numberLikeSchema,
    leader: { type: 'string' },
    phone: { type: 'string' },
    email: { type: 'string' },
    status: integerLikeSchema,
  },
} as const;

export const departmentRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get('/api/system/departments/tree', async () => {
    const list = await fastify.prisma.department.findMany({ orderBy: { sort: 'asc' } });
    return success(
      buildTree(
        list.map((item: { parentId: number | null } & Record<string, unknown>) => ({
          ...item,
          parentId: item.parentId ?? null,
        })),
      ),
    );
  });

  fastify.post<{ Body: DepartmentSaveBody }>('/api/system/departments', {
    schema: { body: departmentSaveBodySchema },
  }, async (request) => {
    const body = request.body;
    validateRequiredFields(request, [{ key: 'name', label: '名称' }], '新增部门', {}, ['name', 'parentId', 'sort', 'leader', 'phone', 'email', 'status']);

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

  fastify.put<{ Params: { id: string }; Body: DepartmentSaveBody }>('/api/system/departments/:id', {
    schema: { body: departmentSaveBodySchema },
  }, async (request) => {
    validateRequiredFields(request, [{ key: 'name', label: '名称' }], '更新部门', {
      departmentId: Number(request.params.id),
    }, ['name', 'parentId', 'sort', 'leader', 'phone', 'email', 'status']);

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
