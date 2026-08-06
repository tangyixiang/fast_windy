import { FastifyPluginAsync, FastifyRequest } from 'fastify';
import type { Prisma } from '@prisma/client';
import fs from 'fs/promises';
import path from 'path';
import { error, success } from '../../utils/response';
import { appendUserDataScopeWhere, parseIdArray, parsePage, type PageQuery } from '../utils/common';
import { integerLikeSchema, nonEmptyStringSchema } from '../utils/schema';
import { validateRequiredFields } from '../utils/validator';
import { hashPassword } from '../../utils/password';

type UserSaveBody = {
  username: string;
  password: string;
  nickname: string;
  email?: string;
  phone?: string;
  avatar?: string;
  status?: number | string;
  deptId?: number | string;
  roleId: number | string;
  postIds?: Array<number | string> | string;
};

const userSaveBodySchema = {
  type: 'object',
  additionalProperties: false,
  required: ['username', 'nickname', 'roleId'],
  properties: {
    username: nonEmptyStringSchema,
    password: { type: 'string' },
    nickname: nonEmptyStringSchema,
    email: { type: 'string' },
    phone: { type: 'string' },
    avatar: { type: 'string' },
    status: integerLikeSchema,
    deptId: integerLikeSchema,
    roleId: integerLikeSchema,
    postIds: {
      anyOf: [
        { type: 'string' },
        {
          type: 'array',
          items: { anyOf: [{ type: 'integer' }, { type: 'string' }] },
        },
      ],
    },
  },
} as const;

export const userRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get<{ Querystring: PageQuery }>('/api/system/users', async (request) => {
    const { page, pageSize, skip } = parsePage(request.query);
    const keyword = request.query.keyword?.trim();

    const where: any = {
      ...(request.query.status !== undefined && request.query.status !== ''
        ? { status: Number(request.query.status) }
        : {}),
      ...(request.query.deptId ? { deptId: Number(request.query.deptId) } : {}),
      ...(keyword
        ? {
            OR: [
              { username: { contains: keyword } },
              { nickname: { contains: keyword } },
              { phone: { contains: keyword } },
            ],
          }
        : {}),
    };

    await appendUserDataScopeWhere(fastify, request.user, where);

    const [list, total] = await Promise.all([
      fastify.prisma.user.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: { id: 'desc' },
        include: { role: true, dept: true, userPosts: { include: { post: true } } },
      }),
      fastify.prisma.user.count({ where }),
    ]);

    const rows = list.map((item: any) => ({
      ...item,
      posts: item.userPosts.map((v: any) => v.post),
      postIds: item.userPosts.map((v: any) => v.postId),
    }));
    return success({ list: rows, total, page, pageSize });
  });

  fastify.post<{ Body: UserSaveBody }>('/api/system/users', {
    schema: { body: userSaveBodySchema },
  }, async (request) => {
    const body = request.body;
    validateRequiredFields(request, [
      { key: 'username', label: '账号' },
      { key: 'password', label: '密码' },
      { key: 'nickname', label: '昵称' },
      { key: 'roleId', label: '角色' },
    ], '新增用户', {}, ['username', 'password', 'nickname', 'email', 'phone', 'avatar', 'status', 'deptId', 'roleId', 'postIds']);

    const exists = await fastify.prisma.user.findUnique({ where: { username: body.username } });
    if (exists) {
      return error('用户名已存在', 400);
    }

    const hashedPassword = await hashPassword(body.password || '123456');
    const postIds = parseIdArray(body.postIds);
    const user = await fastify.prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const created = await tx.user.create({
        data: {
          username: body.username,
          password: hashedPassword,
          nickname: body.nickname,
          email: body.email,
          phone: body.phone,
          avatar: body.avatar,
          status: Number(body.status ?? 0),
          deptId: body.deptId ? Number(body.deptId) : null,
          roleId: Number(body.roleId),
        },
      });
      if (postIds.length) {
        await tx.userPost.createMany({
          data: postIds.map((postId) => ({ userId: created.id, postId })),
          skipDuplicates: true,
        });
      }
      return created;
    });

    return success(user);
  });

  fastify.put<{ Params: { id: string }; Body: UserSaveBody }>('/api/system/users/:id', {
    schema: { body: userSaveBodySchema },
  }, async (request) => {
    const id = Number(request.params.id);
    const body = request.body;
    validateRequiredFields(request, [
      { key: 'username', label: '账号' },
      { key: 'nickname', label: '昵称' },
      { key: 'roleId', label: '角色' },
    ], '更新用户', { userId: id }, ['username', 'password', 'nickname', 'email', 'phone', 'avatar', 'status', 'deptId', 'roleId', 'postIds']);

    const postIds = parseIdArray(body.postIds);
    const hashedPassword = body.password ? await hashPassword(body.password) : undefined;

    const user = await fastify.prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const updated = await tx.user.update({
        where: { id },
        data: {
          nickname: body.nickname,
          email: body.email,
          phone: body.phone,
          avatar: body.avatar,
          status: body.status !== undefined ? Number(body.status) : undefined,
          deptId: body.deptId ? Number(body.deptId) : null,
          roleId: body.roleId ? Number(body.roleId) : undefined,
          ...(hashedPassword ? { password: hashedPassword } : {}),
        },
      });
      if (body.postIds !== undefined) {
        await tx.userPost.deleteMany({ where: { userId: id } });
        if (postIds.length) {
          await tx.userPost.createMany({
            data: postIds.map((postId) => ({ userId: id, postId })),
            skipDuplicates: true,
          });
        }
      }
      return updated;
    });

    return success(user);
  });

  fastify.patch('/api/system/users/:id/status', async (request: FastifyRequest<{ Params: { id: string }; Body: { status: number } }>) => {
    const id = Number(request.params.id);
    const user = await fastify.prisma.user.update({ where: { id }, data: { status: Number(request.body.status) } });
    return success(user);
  });

  fastify.patch('/api/system/users/:id/reset-password', async (request: FastifyRequest<{ Params: { id: string }; Body: { password: string } }>) => {
    const id = Number(request.params.id);
    const hashedPassword = await hashPassword(request.body.password || '123456');
    const user = await fastify.prisma.user.update({ where: { id }, data: { password: hashedPassword } });
    return success(user);
  });

  fastify.patch('/api/system/users/reset-password/batch', async (request: FastifyRequest<{ Body: { userIds: number[]; password?: string } }>) => {
    const userIds = parseIdArray(request.body.userIds || []);
    const hashedPassword = await hashPassword(request.body.password || '123456');
    const result = await fastify.prisma.user.updateMany({
      where: { id: { in: userIds } },
      data: { password: hashedPassword },
    });
    return success({ updated: result.count });
  });

  fastify.post('/api/system/users/upload-avatar', async (request: FastifyRequest<{ Body: { filename: string; contentBase64: string } }>) => {
    const { filename, contentBase64 } = request.body;
    if (!filename || !contentBase64) {
      return error('filename/contentBase64 必填', 400);
    }

    const safeName = `${Date.now()}-${filename.replace(/[^a-zA-Z0-9.\-_]/g, '')}`;
    const uploadDir = path.resolve(process.cwd(), 'uploads');
    await fs.mkdir(uploadDir, { recursive: true });
    const filePath = path.resolve(uploadDir, safeName);

    const base64 = contentBase64.includes(',') ? contentBase64.split(',')[1] : contentBase64;
    await fs.writeFile(filePath, Buffer.from(base64, 'base64'));

    return success({ url: `/uploads/${safeName}` });
  });

  fastify.delete('/api/system/users/:id', async (request: FastifyRequest<{ Params: { id: string } }>) => {
    await fastify.prisma.user.delete({ where: { id: Number(request.params.id) } });
    return success(true);
  });
};
