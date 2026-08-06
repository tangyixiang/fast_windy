import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { sessionStore } from '../services/session-store';

export const setupAuthHooks = (fastify: FastifyInstance) => {
  fastify.addHook('preHandler', async (request: FastifyRequest, reply: FastifyReply) => {
    // 排除免鉴权的公开路径
    const publicPaths = ['/api/auth/login', '/api/auth/register', '/api/health', '/docs', '/uploads'];
    if (publicPaths.some(path => request.url.startsWith(path))) {
      return;
    }

    // 1. JWT 校验
    try {
      await request.jwtVerify();
      const auth = request.headers.authorization;
      if (auth?.startsWith('Bearer ')) {
        const token = auth.slice(7).trim();
        if (await sessionStore.isBlacklisted(token)) {
          return reply.code(401).send({ code: 401, msg: 'Token already invalidated' });
        }
        await sessionStore.touch(token);
      }
    } catch (err) {
      return reply.code(401).send({ code: 401, msg: 'Unauthorized' });
    }

    // 已登录用户的公共基础接口 (如获取个人信息、退出登录)
    const commonAuthPaths = ['/api/auth/profile', '/api/auth/logout'];
    if (commonAuthPaths.some(path => request.url.startsWith(path))) {
      return;
    }

    // 2. 角色与接口权限校验
    const user = request.user as any;
    const roleId = user?.roleId;

    if (!roleId) {
      return reply.code(403).send({ code: 403, msg: 'Forbidden: No role assigned' });
    }

    const role = await fastify.prisma.role.findUnique({
      where: { id: roleId },
      include: {
        rolePermissions: { include: { permission: true } },
        roleMenus: { include: { menu: true } },
      },
    });

    if (!role || role.status === 1) {
      return reply.code(403).send({ code: 403, msg: 'Forbidden: Role is disabled or does not exist' });
    }

    // 超级管理员直接放行
    if (role.code === 'ADMIN') {
      return;
    }

    const reqPath = request.routeOptions?.url || request.url.split('?')[0];
    const reqMethod = request.method;

    // A. 校验角色关联的接口权限点 (RolePermission)
    const hasPermission = role.rolePermissions.some((rp: any) => {
      const p = rp.permission;
      if (!p) return false;
      if (p.path && (reqPath === p.path || reqPath.startsWith(p.path)) && (!p.method || p.method === reqMethod)) {
        return true;
      }
      return false;
    });

    // B. 校验角色关联的菜单路径 (RoleMenu)
    const hasMenu = role.roleMenus.some((rm: any) => {
      const m = rm.menu;
      if (!m) return false;
      if (m.path && reqPath.includes(m.path)) {
        return true;
      }
      return false;
    });

    if (!hasPermission && !hasMenu) {
      return reply.code(403).send({ code: 403, msg: 'Forbidden: 权限不足，无法访问该接口' });
    }
  });
};
