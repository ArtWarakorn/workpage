import 'server-only';
import { cookies } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import { cache } from 'react';
import type { PublicUser } from '@/types/models';
import { hashToken, newToken } from './crypto';
import { supabase } from './supabase';

const isProduction = process.env.NODE_ENV === 'production';
const COOKIE = isProduction ? '__Host-session' : 'session';
const ABSOLUTE_SECONDS = 60 * 60 * 24 * 7; // 7 วัน
const IDLE_MS = 24 * 60 * 60 * 1000; // ไม่ใช้งาน 24 ชั่วโมง
const TOUCH_MS = 10 * 60 * 1000;

const cookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: 'lax',
  path: '/',
} as const;

export interface Session {
  tokenHash: string;
  user: PublicUser;
}

/** session ของคนที่ login อยู่ หรือ null (อ่านครั้งเดียวต่อ request) */
export const getSession = cache(async (): Promise<Session | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;

  const tokenHash = hashToken(token);
  const { data, error } = await supabase
    .from('sessions')
    .select('last_seen_at, users(users_id, users_name, users_profile_url, role, is_active)')
    .eq('token_hash', tokenHash)
    .is('revoked_at', null)
    .gt('expires_at', new Date().toISOString())
    .maybeSingle();

  // ตรวจไม่ได้ = ไม่ให้ผ่าน
  if (error) throw error;
  // บัญชีที่ถูกระงับใช้ session เดิมต่อไม่ได้
  if (!data || !data.users.is_active) return null;

  const idle = Date.now() - Date.parse(data.last_seen_at);
  if (idle > IDLE_MS) return null;
  if (idle > TOUCH_MS) {
    await supabase.from('sessions').update({ last_seen_at: new Date().toISOString() }).eq('token_hash', tokenHash);
  }
  return { tokenHash, user: data.users };
});

/** สำหรับหน้าเว็บ: ถ้าไม่ได้ login ให้ไปหน้า login */
export async function requirePageUser(): Promise<PublicUser> {
  const session = await getSession();
  if (!session) redirect('/login');
  return session.user;
}

/** สำหรับหน้า admin: คนที่ไม่ใช่ admin เห็นเหมือนไม่มีหน้านี้ (ต้องเรียกทุกหน้า ไม่พึ่ง layout) */
export async function requirePageAdmin(): Promise<PublicUser> {
  const user = await requirePageUser();
  if (user.role !== 'admin') notFound();
  return user;
}

/** ออก token ใหม่ทุกครั้งที่ login จึงไม่เกิด session fixation */
export async function createSession(userId: number): Promise<void> {
  const token = newToken();
  const { error } = await supabase.from('sessions').insert({
    token_hash: hashToken(token),
    users_id: userId,
    expires_at: new Date(Date.now() + ABSOLUTE_SECONDS * 1000).toISOString(),
  });
  if (error) throw error;
  (await cookies()).set(COOKIE, token, { ...cookieOptions, maxAge: ABSOLUTE_SECONDS });
}

export async function revokeSession(tokenHash: string): Promise<void> {
  const { error } = await supabase
    .from('sessions')
    .update({ revoked_at: new Date().toISOString() })
    .eq('token_hash', tokenHash);
  if (error) throw error;
}

/** ใช้ตอนเปลี่ยนรหัสผ่าน และ admin ระงับหรือบังคับออก: ตัดการแจ้งเตือนของทุกเครื่องด้วย ไม่ให้เครื่องที่ถูกออกยังเห็นงาน */
export async function revokeAllSessions(userId: number): Promise<void> {
  const { error } = await supabase
    .from('sessions')
    .update({ revoked_at: new Date().toISOString() })
    .eq('users_id', userId)
    .is('revoked_at', null);
  if (error) throw error;
  const { error: pushError } = await supabase.from('push_subscriptions').delete().eq('users_id', userId);
  if (pushError) throw pushError;
}

export async function releasePushFromOthers(endpoint: string, userId: number): Promise<number | null> {
  const { data, error } = await supabase
    .from('push_subscriptions')
    .delete()
    .eq('endpoint', endpoint)
    .neq('users_id', userId)
    .select('users_id');
  if (error) throw error;
  return data[0]?.users_id ?? null;
}

export async function clearSessionCookie(): Promise<void> {
  (await cookies()).set(COOKIE, '', { ...cookieOptions, maxAge: 0 });
}
