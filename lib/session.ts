import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { decryptId } from './encryptId';

/** userId ของคนที่ login อยู่ หรือ null ถ้าไม่มี session ที่ใช้ได้ */
export async function getSessionUserId(): Promise<number | null> {
  const session = (await cookies()).get('session')?.value;
  if (!session) return null;
  const id = decryptId(session);
  return id && /^\d+$/.test(id) ? Number(id) : null;
}

type OwnerCheck = { userId: number; denied?: undefined } | { userId?: undefined; denied: NextResponse };

/** ต้อง login และ (ถ้าระบุ claimedUserId) ต้องเป็นเจ้าของข้อมูลนั้น */
export async function requireUser(claimedUserId?: unknown): Promise<OwnerCheck> {
  const userId = await getSessionUserId();
  if (userId === null) {
    return { denied: NextResponse.json({ error: 'กรุณาเข้าสู่ระบบใหม่' }, { status: 401 }) };
  }
  if (claimedUserId !== undefined && String(claimedUserId) !== String(userId)) {
    return { denied: NextResponse.json({ error: 'ไม่มีสิทธิ์เข้าถึงข้อมูลนี้' }, { status: 403 }) };
  }
  return { userId };
}
