import { FastifyInstance } from 'fastify';

const SLOW_REQUEST_MS = Number(process.env.SLOW_REQUEST_MS || 300);
const LOG_TEXT_LIMIT = Number(process.env.LOG_TEXT_LIMIT || 4000);
const DB_TEXT_LIMIT = Number(process.env.DB_LOG_TEXT_LIMIT || 1000);

const methodToBizType: Record<string, string> = {
  POST: 'INSERT',
  PUT: 'UPDATE',
  PATCH: 'UPDATE',
  DELETE: 'DELETE',
};

const sensitiveKeyPattern = /(password|passwd|pwd|token|authorization|secret|accessToken|refreshToken)/i;

const truncate = (text: string, limit: number): string => {
  if (text.length <= limit) {
    return text;
  }
  const suffix = `...<truncated ${text.length - limit} chars>`;
  if (limit <= suffix.length) {
    return text.slice(0, limit);
  }
  return `${text.slice(0, limit - suffix.length)}${suffix}`;
};

const safeSerialize = (data: unknown, limit = LOG_TEXT_LIMIT): string => {
  if (data === undefined || data === null) {
    return '';
  }
  let obj = data;
  if (typeof data === 'string') {
    const trimmed = data.trim();
    if ((trimmed.startsWith('{') && trimmed.endsWith('}')) || (trimmed.startsWith('[') && trimmed.endsWith(']'))) {
      try {
        obj = JSON.parse(trimmed);
      } catch {
        return truncate(data, limit);
      }
    } else {
      return truncate(data, limit);
    }
  }
  try {
    const serialized = JSON.stringify(obj, (key, value) => {
      if (sensitiveKeyPattern.test(key)) {
        return '***';
      }
      if (typeof value === 'bigint') {
        return value.toString();
      }
      if (Buffer.isBuffer(value)) {
        return `<Buffer length=${value.length}>`;
      }
      return value;
    });
    return truncate(serialized ?? '', limit);
  } catch {
    return truncate(String(data), limit);
  }
};

const detectModule = (url: string): string => {
  const match = url.match(/^\/api\/system\/([^/?]+)/);
  return match ? match[1] : 'system';
};

const getFullRequestUrl = (request: any): string => {
  const protocol = request.protocol || 'http';
  const host = request.headers?.host || request.hostname || '';
  const rawUrl = request.raw?.url || request.url || '';
  return `${protocol}://${host}${rawUrl}`;
};

export const setupLoggingHooks = (fastify: FastifyInstance) => {
  fastify.addHook('onRequest', async (request) => {
    (request as any).__requestStartAt = Date.now();
  });

  fastify.addHook('preHandler', async (request) => {
    const routePath = request.routeOptions?.url || request.url.split('?')[0];

    let user = request.user as any;
    if (!user && request.headers.authorization) {
      try {
        await request.jwtVerify();
        user = request.user as any;
      } catch {
        user = null;
      }
    }

    let operatorText = '';
    if (user) {
      let nickname = user.nickname;
      let username = user.username;

      if (!nickname && user.id) {
        try {
          const dbUser = await fastify.prisma.user.findUnique({
            where: { id: user.id },
            select: { nickname: true, username: true },
          });
          if (dbUser) {
            nickname = dbUser.nickname;
            username = dbUser.username || username;
          }
        } catch {
          // ignore
        }
      }

      const name = nickname || username || '';
      const account = username || '';
      if (name || account) {
        operatorText = `姓名: ${name}, 账号: ${account}`;
      }
    }

    request.log.info('-------------------用户发起请求-----------------');
    request.log.info(`HTTP请求地址 : ${getFullRequestUrl(request)}`);
    request.log.info(`HTTP请求方法 : ${request.method}`);
    request.log.info(`HTTP请求类型 : ${request.headers['content-type'] || ''}`);
    request.log.info(`请求IP地址 : ${request.ip}`);
    request.log.info(`操作人员 : ${operatorText}`);
    request.log.info(`业务请求方法 : ${request.method} ${routePath}`);

    const queryText = safeSerialize(request.query);
    const bodyText = safeSerialize(request.body);
    if (queryText) {
      request.log.info(`HTTP请求Query参数 : ${queryText}`);
    }
    if (bodyText) {
      request.log.info(`HTTP请求Body参数 : ${bodyText}`);
    }
  });

  fastify.addHook('onSend', async (request, reply, payload) => {
    const responseText = safeSerialize(payload);
    if (responseText) {
      request.log.info(`方法的返回值 : ${responseText}`);
    }

    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method)) {
      const startTime = (request as any).__requestStartAt || Date.now();
      const cost = Date.now() - startTime;
      const bizType = methodToBizType[request.method] || request.method;
      const routePath = request.routeOptions?.url || request.url.split('?')[0];
      const moduleName = detectModule(routePath);
      const username = (request.user as any)?.username || 'anonymous';

      fastify.prisma.sysLog.create({
        data: {
          username,
          module: `${moduleName}:${bizType}`,
          method: request.method,
          path: routePath,
          query: safeSerialize(request.query, DB_TEXT_LIMIT),
          body: safeSerialize(request.body, DB_TEXT_LIMIT),
          response: safeSerialize(payload, DB_TEXT_LIMIT),
          ip: request.ip,
          status: reply.statusCode,
          cost: cost,
        },
      }).catch((err: any) => {
        fastify.log.error({ err }, 'Failed to save SysLog');
      });
    }

    return payload;
  });

  fastify.addHook('onResponse', async (request) => {
    const startTime = (request as any).__requestStartAt || Date.now();
    const cost = Date.now() - startTime;
    request.log.info(`共花费:${cost}毫秒`);
    if (cost > SLOW_REQUEST_MS) {
      const routePath = request.routeOptions?.url || request.url.split('?')[0];
      request.log.warn(`方法名称:${request.method} ${routePath},花费:${cost}毫秒,此接口处理时间过长，需要优化！`);
    }
  });

  fastify.addHook('onError', async (request, _reply, error) => {
    request.log.error({ err: error }, '方法异常时执行.....');
  });
};
