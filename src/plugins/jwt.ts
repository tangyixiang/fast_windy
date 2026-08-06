import fp from 'fastify-plugin';
import fastifyJwt from '@fastify/jwt';

declare module '@fastify/jwt' {
  interface FastifyJWT {
    payload: {
      id: number;
      username: string;
      nickname?: string;
      roleId: number;
      roleCode: string;
    };
    user: {
      id: number;
      username: string;
      nickname?: string;
      roleId: number;
      roleCode: string;
    };
  }
}

const jwtPlugin = fp(async (fastify) => {
  fastify.register(fastifyJwt, {
    secret: process.env.JWT_SECRET || 'super-secret-key',
  });

  fastify.decorate('authenticate', async (request: any, reply: any) => {
    try {
      await request.jwtVerify();
    } catch (err) {
      reply.code(401).send({
        code: 401,
        msg: 'Unauthorized',
        timestamp: Date.now(),
      });
    }
  });
});

export default jwtPlugin;

declare module 'fastify' {
  interface FastifyInstance {
    authenticate: any;
  }
}
