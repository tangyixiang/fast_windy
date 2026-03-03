import path from 'path';

export const loggerConfig = {
  level: process.env.LOG_LEVEL || 'info',
  transport: {
    targets: [
      {
        target: path.resolve(process.cwd(), 'pino-roll-pretty.transport.js'),
        options: {
          file: path.resolve(process.env.LOG_PATH || './logs/fast-windy.log'),
          frequency: 'daily',
          dateFormat: 'yyyy-MM-dd',
          mkdir: true,
          translateTime: 'SYS:yyyy-mm-dd HH:MM:ss.l o',
          ignore: 'pid,hostname',
        },
        level: 'info',
      },
      {
        target: path.resolve(process.cwd(), 'pino-pretty-reqid.transport.js'),
        options: {
          colorize: true,
          translateTime: 'SYS:yyyy-mm-dd HH:MM:ss.l o',
          ignore: 'pid,hostname',
        },
        level: 'info',
      }
    ],
  },
};
