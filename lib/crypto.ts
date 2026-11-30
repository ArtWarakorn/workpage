import 'server-only';
import { createHash, createHmac, randomBytes } from 'node:crypto';
import { getSecret } from './env';

export const newToken = () => randomBytes(32).toString('base64url');

/** token สุ่ม 256 บิต จึงใช้ hash ธรรมดาได้ */
export const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

/** ใช้กับข้อมูลที่เดาได้ เช่น IP และชื่อผู้ใช้ ก่อนเก็บลง log หรือ rate limit */
export const pseudonymize = (value: string) =>
  createHmac('sha256', getSecret()).update(value).digest('hex').slice(0, 32);
