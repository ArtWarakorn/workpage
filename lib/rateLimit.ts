import 'server-only';
import { supabase } from './supabase';

export interface RateLimit {
  name: string;
  limit: number;
  windowSeconds: number;
}

export const LIMITS = {
  loginIp: { name: 'login-ip', limit: 30, windowSeconds: 900 },
  // นับเฉพาะครั้งที่รหัสผิด และแยกตามบัญชี+IP คนอื่นจึงล็อกบัญชีของเราจากเครื่องของเขาเองไม่ได้
  loginAccountIp: { name: 'login-account-ip', limit: 10, windowSeconds: 900 },
  // เพดานรวมของบัญชีจากทุก IP สูงกว่าด้านบนมาก เพื่อให้คนที่เดารหัสจาก IP เดียวไปไม่ถึง
  loginAccount: { name: 'login-account', limit: 100, windowSeconds: 900 },
  // ต่อ IP และเผื่อไว้ เพราะนักศึกษาอาจใช้ Wi-Fi มหาวิทยาลัยร่วมกัน
  register: { name: 'register-ip', limit: 20, windowSeconds: 3600 },
  password: { name: 'password-user', limit: 5, windowSeconds: 900 },
  // กันคนนอกยิงรัวจน audit log เต็มและแจ้งเตือนท่วม
  auditNoise: { name: 'audit-noise', limit: 20, windowSeconds: 900 },
  write: { name: 'write-user', limit: 120, windowSeconds: 60 },
} satisfies Record<string, RateLimit>;

/** true = ยังไม่เกินโควตา ถ้าตรวจไม่ได้จะ throw (fail closed) */
export async function allow(limit: RateLimit, subject: string): Promise<boolean> {
  const { data, error } = await supabase.rpc('hit_rate_limit', {
    p_key: `${limit.name}:${subject}`,
    p_limit: limit.limit,
    p_window_seconds: limit.windowSeconds,
  });
  if (error) throw error;
  return data === true;
}

/**
 * true = โควตาที่นับเฉพาะครั้งที่ล้มเหลวเต็มแล้ว อ่านอย่างเดียว ไม่นับเพิ่ม
 * ใช้คู่กับ recordFailure (เช็กก่อน แล้วนับเมื่อล้มเหลวเท่านั้น)
 */
export async function isExhausted(limit: RateLimit, subject: string): Promise<boolean> {
  const { data, error } = await supabase
    .from('rate_limits')
    .select('hits, window_start')
    .eq('key', `${limit.name}:${subject}`)
    .maybeSingle();
  if (error) throw error;
  if (!data) return false;
  const windowOpen = Date.now() - Date.parse(data.window_start) < limit.windowSeconds * 1000;
  return windowOpen && data.hits >= limit.limit;
}

/** นับหนึ่งครั้งที่ล้มเหลว */
export async function recordFailure(limit: RateLimit, subject: string): Promise<void> {
  await allow(limit, subject);
}

/** ล้างตัวนับ เช่น หลัง login สำเร็จ */
export async function reset(limit: RateLimit, subject: string): Promise<void> {
  const { error } = await supabase.from('rate_limits').update({ hits: 0 }).eq('key', `${limit.name}:${subject}`);
  if (error) throw error;
}
