// @ts-nocheck
import { FastifyInstance } from 'fastify';

export type PageQuery = {
  page?: string;
  pageSize?: string;
  keyword?: string;
  status?: string;
  type?: string;
  dictTypeId?: string;
  deptId?: string;
};

export const parsePage = (query: PageQuery) => {
  const page = Number(query.page || 1);
  const pageSize = Number(query.pageSize || 10);
  const skip = (page - 1) * pageSize;
  return { page, pageSize, skip };
};

export const parseIdArray = (value: unknown): number[] => {
  if (Array.isArray(value)) {
    return value.map((id) => Number(id)).filter((id) => Number.isFinite(id));
  }
  if (typeof value === 'string') {
    return value
      .split(',')
      .map((id) => Number(id.trim()))
      .filter((id) => Number.isFinite(id));
  }
  return [];
};

type TreeNode<T> = T & { children?: TreeNode<T>[] };

export const buildTree = <T extends { id: number; parentId: number | null }>(items: T[]) => {
  const map = new Map<number, TreeNode<T>>();
  const roots: TreeNode<T>[] = [];

  items.forEach((item) => {
    map.set(item.id, { ...item, children: [] });
  });

  map.forEach((node) => {
    if (node.parentId && map.has(node.parentId)) {
      map.get(node.parentId)?.children?.push(node);
    } else {
      roots.push(node);
    }
  });

  return roots;
};

const getRoleScopeFromConfig = async (fastify: FastifyInstance, roleId: number, roleCode?: string) => {
  if (roleCode === 'ADMIN') {
    return 1;
  }
  const row = await fastify.prisma.config.findUnique({ where: { key: `role:dataScope:${roleId}` } });
  return row ? Number(row.value || 3) : 3;
};

export const getDeptDescendantIds = async (fastify: FastifyInstance, rootDeptId: number): Promise<number[]> => {
  const all = await fastify.prisma.department.findMany({ select: { id: true, parentId: true } });
  const graph = new Map<number, number[]>();

  for (const item of all) {
    if (item.parentId) {
      if (!graph.has(item.parentId)) {
        graph.set(item.parentId, []);
      }
      graph.get(item.parentId)?.push(item.id);
    }
  }

  const result: number[] = [];
  const stack = [rootDeptId];
  while (stack.length) {
    const current = stack.pop() as number;
    result.push(current);
    const children = graph.get(current) || [];
    stack.push(...children);
  }
  return result;
};

export const appendUserDataScopeWhere = async (
  fastify: FastifyInstance,
  loginUser: any,
  where: Record<string, any>,
) => {
  const me = await fastify.prisma.user.findUnique({
    where: { id: loginUser.id },
    include: { role: true },
  });

  if (!me) {
    return where;
  }

  const scope = await getRoleScopeFromConfig(fastify, me.roleId, me.role?.code);

  if (scope === 1) {
    return where;
  }

  if (scope === 4) {
    where.id = me.id;
    return where;
  }

  if (!me.deptId) {
    where.id = -1;
    return where;
  }

  if (scope === 3) {
    where.deptId = me.deptId;
    return where;
  }

  if (scope === 2) {
    const deptIds = await getDeptDescendantIds(fastify, me.deptId);
    where.deptId = { in: deptIds };
    return where;
  }

  if (scope === 5) {
    const customConfig = await fastify.prisma.config.findUnique({
      where: { key: `role:dataScopeDepts:${me.roleId}` },
    });
    const deptIds = parseIdArray(customConfig?.value || '');
    where.deptId = deptIds.length ? { in: deptIds } : -1;
    return where;
  }

  return where;
};
