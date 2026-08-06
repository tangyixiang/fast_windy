import bcrypt from 'bcryptjs';

const SALT_ROUNDS = 10;

/**
 * 对明文密码进行 BCrypt 哈希加密（兼容 Spring Security BCryptPasswordEncoder）
 */
export async function hashPassword(password: string): Promise<string> {
  if (!password) {
    return password;
  }
  return bcrypt.hash(password, SALT_ROUNDS);
}

/**
 * 校验明文密码与数据库存的哈希密码是否匹配。
 * 如果数据库存储的是旧的明文密码，同时兼容解密比对。
 */
export async function verifyPassword(password: string, hashOrPlain: string): Promise<boolean> {
  if (!password || !hashOrPlain) {
    return false;
  }
  // 判断是否为 BCrypt 哈希开头的格式（$2a$, $2b$, $2y$）
  if (/^\$2[aby]\$/.test(hashOrPlain)) {
    return bcrypt.compare(password, hashOrPlain);
  }
  // 兼容原有数据库明文对比
  return password === hashOrPlain;
}

/**
 * 判断指定字符串是否已经是 BCrypt 哈希格式
 */
export function isBcryptHash(str: string): boolean {
  return /^\$2[aby]\$/.test(str);
}
