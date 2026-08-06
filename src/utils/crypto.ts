import crypto from 'crypto';

// 从环境变量读取配置，未配置时回退使用默认设置
const rawKey = process.env.AES_KEY || 'fastwindy#2026#';
const rawIv = process.env.AES_IV || 'fastwindy#2026#';

// 规范填充至 16 字节 (128 bit) 标准 AES 块大小
const keyStr = rawKey.padEnd(16, '0').slice(0, 16);
const ivStr = rawIv.padEnd(16, '0').slice(0, 16);

const AES_KEY_BUF = Buffer.from(keyStr, 'utf8');
const AES_IV_BUF = Buffer.from(ivStr, 'utf8');

/**
 * 后端 AES-128-CBC 解密密码
 * @param cipherText Base64 格式的密文字符串
 */
export function decryptPassword(cipherText: string): string {
  if (!cipherText) {
    return cipherText;
  }
  try {
    const decipher = crypto.createDecipheriv('aes-128-cbc', AES_KEY_BUF, AES_IV_BUF);
    let decrypted = decipher.update(cipherText, 'base64', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  } catch {
    // 若解密失败（例如调试或非前端传入的明文密码），回退使用原字符串
    return cipherText;
  }
}
