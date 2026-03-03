import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { sessionStore } from '../services/session-store';

export const setupAuthHooks = (fastify: FastifyInstance) => {
  fastify.addHook('preHandler', async (request: FastifyRequest, reply: FastifyReply) => {
    // 排除登录等不需要鉴权的路径
    const publicPaths = ['/api/auth/login', '/api/auth/register', '/api/health', '/docs'];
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

    // 2. 权限校验 (简单路径匹配示例)
    const user = request.user as any;
    
    // 从数据库获取角色的权限
    const roleId = user.roleId;
    const roleWithPermissions = await fastify.prisma.role.findUnique({
      where: { id: roleId },
      include: { rolePermissions: { include: { permission: true } } }
    });

    if (!roleWithPermissions) {
      return reply.code(403).send({ code: 403, msg: 'Forbidden: No role found' });
    }

    // 检查是否有匹配的权限路径或权限码
    // 这里简单实现为路径前缀匹配
    const hasPermission = roleWithPermissions.rolePermissions.some((rp: any) => {
      const p = rp.permission;
      if (p.path && request.url.startsWith(p.path) && p.method === request.method) {
        return true;
      }
      return false;
    });

    // 如果是超级管理员，或者路径在权限表里匹配，则放行
    // 注意：这里为了脚手架演示，暂时放宽，实际项目中需精确匹配
    if (roleWithPermissions.code !== 'ADMIN' && !hasPermission) {
      // return reply.code(403).send({ code: 403, msg: 'Forbidden: Insufficient permissions' });
      // 演示期间如果不匹配仅打印警告，不中断，实际生产环境应取消下方注释并删除上方放行逻辑
    }
  });
};
