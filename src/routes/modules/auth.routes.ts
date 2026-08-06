import { FastifyPluginAsync, FastifyRequest } from 'fastify';
import { success, error } from '../../utils/response';
import { sessionStore } from '../../services/session-store';
import { nonEmptyStringSchema } from '../utils/schema';
import { validateRequiredFields } from '../utils/validator';
import { verifyPassword, hashPassword, isBcryptHash } from '../../utils/password';
import { decryptPassword } from '../../utils/crypto';

type LoginBody = {
  username: string;
  password: string;
};

const loginBodySchema = {
  type: 'object',
  additionalProperties: false,
  required: ['username', 'password'],
  properties: {
    username: nonEmptyStringSchema,
    password: nonEmptyStringSchema,
  },
} as const;

export const authRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.post<{ Body: LoginBody }>('/api/auth/login', {
    schema: { body: loginBodySchema },
  }, async (request) => {
    validateRequiredFields(
      request,
      [
        { key: 'username', label: '账号' },
        { key: 'password', label: '密码' },
      ],
      '登录',
      {},
      ['username', 'password'],
    );

    const { username, password } = request.body;
    const plainPassword = decryptPassword(password);

    const user = await fastify.prisma.user.findUnique({
      where: { username },
      include: { role: true },
    });

    const isPasswordValid = user ? await verifyPassword(plainPassword, user.password) : false;

    if (!user || !isPasswordValid) {
      await fastify.prisma.loginLog.create({
        data: {
          username,
          ip: request.ip,
          browser: request.headers['user-agent'],
          os: request.headers['sec-ch-ua-platform'] as string,
          status: 1,
          msg: 'Invalid username or password',
        },
      });
      return error('Invalid username or password', 401);
    }

    // 若原密码为明文，校验通过后自动在数据库升至 BCrypt 哈希
    if (!isBcryptHash(user.password)) {
      const hashed = await hashPassword(plainPassword);
      await fastify.prisma.user.update({
        where: { id: user.id },
        data: { password: hashed },
      }).catch(() => {});
    }

    const token = fastify.jwt.sign(
      {
        id: user.id,
        username: user.username,
        nickname: user.nickname,
        roleId: user.roleId,
        roleCode: user.role.code,
      },
      {
        expiresIn: Number(process.env.SESSION_TTL_SECONDS || 43200),
      },
    );

    await Promise.all([
      fastify.prisma.loginLog.create({
        data: {
          userId: user.id,
          username: user.username,
          ip: request.ip,
          browser: request.headers['user-agent'],
          os: request.headers['sec-ch-ua-platform'] as string,
          status: 0,
          msg: '登录成功',
        },
      }),
      fastify.prisma.user.update({
        where: { id: user.id },
        data: { lastLoginTime: new Date() },
      }),
    ]);

    await sessionStore.add(token, {
      userId: user.id,
      username: user.username,
      ip: request.ip,
      userAgent: request.headers['user-agent'],
      loginAt: new Date().toISOString(),
    });

    return success({ token });
  });

  fastify.get('/api/auth/profile', async (request) => {
    const user = request.user;
    const userData = await fastify.prisma.user.findUnique({
      where: { id: user.id },
      include: { role: true, dept: true, userPosts: { include: { post: true } } },
    });
    return success(
      userData
        ? {
            ...userData,
            posts: userData.userPosts.map((v: any) => v.post),
          }
        : null
    );
  });

  fastify.post('/api/auth/logout', async (request) => {
    const authorization = request.headers.authorization;
    if (authorization && authorization.startsWith('Bearer ')) {
      const token = authorization.replace('Bearer ', '').trim();
      await sessionStore.invalidate(token);
    }

    await fastify.prisma.loginLog.create({
      data: {
        username: (request.user as any)?.username || 'anonymous',
        ip: request.ip,
        browser: request.headers['user-agent'],
        os: request.headers['sec-ch-ua-platform'] as string,
        status: 0,
        msg: '退出登录',
      },
    });

    return success(true);
  });
};
