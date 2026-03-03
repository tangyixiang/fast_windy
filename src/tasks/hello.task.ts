import { FastifyInstance } from 'fastify';

export default (fastify: FastifyInstance) => {
  return {
    name: 'HelloTask',
    schedule: '* * * * *', // 每分钟
    run: async () => {
      // 执行业务逻辑
      console.log('Hello Task Running...');
    },
  };
};
