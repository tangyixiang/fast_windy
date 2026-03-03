import fs from 'fs/promises';
import path from 'path';
import { createReadStream, createWriteStream } from 'fs';
import { createGzip } from 'zlib';
import { pipeline } from 'stream/promises';

const DEFAULT_LOG_PATH = path.resolve('./logs/fast-windy.log');
const DAY_MS = 24 * 60 * 60 * 1000;

const parseDateFromLogName = (name: string): Date | null => {
  const match = name.match(/(\d{4}-\d{2}-\d{2})/);
  if (!match) {
    return null;
  }
  const date = new Date(`${match[1]}T00:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
};

const startOfToday = (): Date => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
};

export const archiveOldLogFiles = async (
  logger: { info: (...args: unknown[]) => void; warn: (...args: unknown[]) => void; error: (...args: unknown[]) => void }
): Promise<void> => {
  const activeLogPath = path.resolve(process.env.LOG_PATH || DEFAULT_LOG_PATH);
  const logsDir = path.dirname(activeLogPath);
  const activeLogFile = path.basename(activeLogPath);
  const yesterdayStart = new Date(startOfToday().getTime() - DAY_MS);

  try {
    await fs.access(logsDir);
  } catch {
    return;
  }

  const entries = await fs.readdir(logsDir, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isFile()) {
      continue;
    }

    const name = entry.name;
    if (!name.endsWith('.log') || name === activeLogFile) {
      continue;
    }

    const absPath = path.join(logsDir, name);
    const gzPath = `${absPath}.gz`;
    const datedAt = parseDateFromLogName(name);

    let shouldArchive = false;
    if (datedAt) {
      shouldArchive = datedAt < yesterdayStart;
    } else {
      const stat = await fs.stat(absPath);
      shouldArchive = stat.mtime < yesterdayStart;
    }

    if (!shouldArchive) {
      continue;
    }

    try {
      await fs.access(gzPath);
      await fs.unlink(absPath);
      continue;
    } catch {
      // gz not exists, continue archive.
    }

    try {
      await pipeline(createReadStream(absPath), createGzip(), createWriteStream(gzPath));
      await fs.unlink(absPath);
      logger.info({ file: name }, 'Archived old log file');
    } catch (err) {
      logger.warn({ err, file: name }, 'Failed to archive old log file');
    }
  }
};
