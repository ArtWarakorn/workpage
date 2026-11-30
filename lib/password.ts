import 'server-only';
import bcrypt from 'bcryptjs';

const COST = 11;

// ใช้เทียบเมื่อไม่พบผู้ใช้ ให้ใช้เวลาใกล้เคียงกัน จะได้เดาไม่ได้ว่ามีบัญชีไหม (cost 10 เท่ารหัสเดิมในระบบ)
const DUMMY_HASH = bcrypt.hashSync('no-such-user', 10);

export const hashPassword = (password: string) => bcrypt.hash(password, COST);

export const verifyPassword = (password: string, hash: string | undefined) =>
  bcrypt.compare(password, hash ?? DUMMY_HASH).then((match) => match && hash !== undefined);
