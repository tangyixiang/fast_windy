import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

const cwd = process.cwd();
const nodeEnv = process.env.NODE_ENV === 'production' ? 'production' : 'development';

const baseEnvPath = path.resolve(cwd, '.env');
const modeEnvPath = path.resolve(cwd, `.env.${nodeEnv}`);

if (fs.existsSync(baseEnvPath)) {
  dotenv.config({ path: baseEnvPath });
}

if (fs.existsSync(modeEnvPath)) {
  dotenv.config({ path: modeEnvPath, override: true });
}

process.env.NODE_ENV = nodeEnv;
