import 'server-only';
import { supabase } from './supabase';

export interface RateLimit {
  name: string;
  limit: number;
  windowSeconds: number;
}

export const LIMITS = {
  loginIp: { name: 'login-ip', limit: 150, windowSeconds: 900 },
  loginIpTotal: { name: 'login-ip-total', limit: 600, windowSeconds: 900 },
  loginAccountIp: { name: 'login-account-ip', limit: 10, windowSeconds: 900 },
  loginAccount: { name: 'login-account', limit: 100, windowSeconds: 900 },
  // ต่อ IP และเผื่อไว้ เพราะนักศึกษาอาจใช้ Wi-Fi มหาวิทยาลัยร่วมกัน
  register: { name: 'register-ip', limit: 100, windowSeconds: 3600 },
  password: { name: 'password-user', limit: 5, windowSeconds: 900 },
  // กันคนนอกยิงรัวจน audit log เต็มและแจ้งเตือนท่วม
  auditNoise: { name: 'audit-noise', limit: 20, windowSeconds: 900 },
  write: { name: 'write-user', limit: 120, windowSeconds: 60 },
  // ส่งแจ้งเตือนทดสอบไปเครื่องตัวเอง กันใช้ยิงรัวผ่าน push service
  pushTest: { name: 'push-test-user', limit: 5, windowSeconds: 900 },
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

export async function refund(limit: RateLimit, subject: string): Promise<void> {
  const { error } = await supabase.rpc('refund_rate_limit', { p_key: `${limit.name}:${subject}` });
  if (error) console.error(JSON.stringify({ refundFailed: limit.name, message: error.message }));
}
