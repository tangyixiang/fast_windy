import Redis from 'ioredis';
import { idUtil } from '../utils/idutil';

export interface OnlineSession {
  sid: string;
  token: string;
  userId: number;
  username: string;
  ip?: string;
  userAgent?: string;
  loginAt: string;
  lastActiveAt: string;
  status: 0 | 1;
}

const ONLINE_SESSION_PREFIX = 'session:online:';
const BLACKLIST_PREFIX = 'session:blacklist:';
const SESSION_TTL_SECONDS = Number(process.env.SESSION_TTL_SECONDS || 12 * 60 * 60);
const BLACKLIST_TTL_SECONDS = Number(process.env.BLACKLIST_TTL_SECONDS || 12 * 60 * 60);

class SessionStore {
  private redis: Redis | null = null;
  private readonly sessions = new Map<string, OnlineSession>();
  private readonly blacklist = new Set<string>();

  setRedis(redis: Redis | null) {
    this.redis = redis;
  }

  private sessionKey(token: string) {
    return `${ONLINE_SESSION_PREFIX}${token}`;
  }

  private blacklistKey(token: string) {
    return `${BLACKLIST_PREFIX}${token}`;
  }

  async add(token: string, payload: Omit<OnlineSession, 'sid' | 'token' | 'lastActiveAt' | 'status'>) {
    const now = new Date().toISOString();
    const session: OnlineSession = {
      sid: idUtil.snowflake(),
      token,
      ...payload,
      lastActiveAt: now,
      status: 0,
    };

    if (!this.redis) {
      this.sessions.set(token, session);
      return;
    }

    await this.redis.set(this.sessionKey(token), JSON.stringify(session), 'EX', SESSION_TTL_SECONDS);
  }

  async touch(token: string) {
    if (!this.redis) {
      const session = this.sessions.get(token);
      if (!session || session.status === 1) {
        return;
      }
      session.lastActiveAt = new Date().toISOString();
      return;
    }

    const key = this.sessionKey(token);
    const row = await this.redis.get(key);
    if (!row) {
      return;
    }

    const session = JSON.parse(row) as OnlineSession;
    if (session.status === 1) {
      return;
    }

    session.lastActiveAt = new Date().toISOString();
    await this.redis.set(key, JSON.stringify(session), 'EX', SESSION_TTL_SECONDS);
  }

  async invalidate(token: string) {
    if (!this.redis) {
      const session = this.sessions.get(token);
      if (session) {
        session.status = 1;
        session.lastActiveAt = new Date().toISOString();
      }
      this.blacklist.add(token);
      return;
    }

    const key = this.sessionKey(token);
    const row = await this.redis.get(key);
    if (row) {
      const session = JSON.parse(row) as OnlineSession;
      session.status = 1;
      session.lastActiveAt = new Date().toISOString();
      await this.redis.set(key, JSON.stringify(session), 'EX', SESSION_TTL_SECONDS);
    }

    await this.redis.set(this.blacklistKey(token), '1', 'EX', BLACKLIST_TTL_SECONDS);
  }

  async isBlacklisted(token: string) {
    if (!this.redis) {
      return this.blacklist.has(token);
    }

    const exists = await this.redis.exists(this.blacklistKey(token));
    return exists === 1;
  }

  async list(keyword = '') {
    const q = keyword.trim();

    if (!this.redis) {
      const rows = [...this.sessions.values()].filter((item) => item.status === 0);
      if (!q) {
        return rows;
      }
      return rows.filter((item) => item.username.includes(q));
    }

    const result: OnlineSession[] = [];
    let cursor = '0';

    do {
      const [nextCursor, keys] = await this.redis.scan(cursor, 'MATCH', `${ONLINE_SESSION_PREFIX}*`, 'COUNT', 200);
      cursor = nextCursor;

      if (!keys.length) {
        continue;
      }

      const values = await this.redis.mget(...keys);
      for (const value of values) {
        if (!value) {
          continue;
        }

        const item = JSON.parse(value) as OnlineSession;
        if (item.status !== 0) {
          continue;
        }

        if (!q || item.username.includes(q)) {
          result.push(item);
        }
      }
    } while (cursor !== '0');

    return result;
  }

  async cleanInactive(maxInactiveMinutes = 30): Promise<number> {
    const cutoff = Date.now() - maxInactiveMinutes * 60 * 1000;
    let count = 0;

    if (!this.redis) {
      for (const [token, session] of this.sessions.entries()) {
        if (session.status === 0 && new Date(session.lastActiveAt).getTime() < cutoff) {
          session.status = 1;
          this.blacklist.add(token);
          count++;
        }
      }
      return count;
    }

    const all = await this.list();
    for (const session of all) {
      if (new Date(session.lastActiveAt).getTime() < cutoff) {
        await this.invalidate(session.token);
        count++;
      }
    }
    return count;
  }
}

export const sessionStore = new SessionStore();
