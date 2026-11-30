import 'server-only';
import bcrypt from 'bcryptjs';

const COST = 11;

// ใช้เทียบเมื่อไม่พบผู้ใช้ ต้องใช้ cost เดียวกัน ไม่งั้นเวลาตอบจะบอกว่ามีบัญชีไหม
const DUMMY_HASH = bcrypt.hashSync('no-such-user', COST);

export const hashPassword = (password: string) => bcrypt.hash(password, COST);

export const verifyPassword = (password: string, hash: string | undefined) =>
  bcrypt.compare(password, hash ?? DUMMY_HASH).then((match) => match && hash !== undefined);

/** รหัสเก่าที่เข้ารหัสด้วย cost ต่ำกว่าปัจจุบัน */
export const needsRehash = (hash: string) => bcrypt.getRounds(hash) < COST;
