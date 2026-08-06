import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

const cwd = process.cwd();
const isProd = process.env.NODE_ENV === 'production';

// 本地环境读取 .env，生产环境读取 .env.production
const envFile = isProd ? '.env.production' : '.env';
const envPath = path.resolve(cwd, envFile);

if (fs.existsSync(envPath)) {
  dotenv.config({ path: envPath, override: true });
} else if (isProd && fs.existsSync(path.resolve(cwd, '.env'))) {
  dotenv.config({ path: path.resolve(cwd, '.env'), override: true });
}

process.env.NODE_ENV = isProd ? 'production' : 'development';
