import CryptoJS from 'crypto-js';

// 从环境变量读取配置，未配置时回退使用默认设置
const rawKey = (import.meta.env.VITE_AES_KEY as string) || 'fastwindy#2026#';
const rawIv = (import.meta.env.VITE_AES_IV as string) || 'fastwindy#2026#';

// 规范填充至 16 字节 (128 bit) 标准 AES 块大小
const keyStr = rawKey.padEnd(16, '0').slice(0, 16);
const ivStr = rawIv.padEnd(16, '0').slice(0, 16);

const AES_KEY_BYTES = CryptoJS.enc.Utf8.parse(keyStr);
const AES_IV_BYTES = CryptoJS.enc.Utf8.parse(ivStr);

/**
 * 前端登录密码 AES-128-CBC 加密
 */
export function encryptPassword(plainPassword: string): string {
  if (!plainPassword) {
    return plainPassword;
  }
  const encrypted = CryptoJS.AES.encrypt(plainPassword, AES_KEY_BYTES, {
    iv: AES_IV_BYTES,
    mode: CryptoJS.mode.CBC,
    padding: CryptoJS.pad.Pkcs7,
  });
  return encrypted.toString();
}
