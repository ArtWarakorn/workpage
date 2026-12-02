import { NextResponse, after } from 'next/server';
import { audit } from '@/lib/audit';
import { pseudonymize } from '@/lib/crypto';
import { HttpError, openRoute, readJson, tooManyRequests } from '@/lib/http';
import { hashPassword, needsRehash, verifyPassword } from '@/lib/password';
import { LIMITS, allow, isExhausted, recordFailure, reset } from '@/lib/rateLimit';
import { createSession } from '@/lib/session';
import { supabase } from '@/lib/supabase';
import { loginSchema } from '@/lib/validation';

/**
 * หาผู้ใช้โดยไม่สนตัวพิมพ์ ให้ตรงกับ unique index ของตอนสมัคร (lower(users_name))
 * ตัวอักขระพิเศษของ LIKE ต้อง escape ส่วน * ถูก PostgREST แปลงเป็น % จึงใช้ _ แทน แล้วเลือกผลที่ตรงเป๊ะก่อน
 */
async function findUser(username: string) {
  const pattern = username.replace(/[\\%_]/g, '\\$&').replaceAll('*', '_');
  const { data, error } = await supabase
    .from('users')
    .select('users_id, users_name, password, is_active')
    .ilike('users_name', pattern)
    .limit(2);
  if (error) throw error;
  return data.find((u) => u.users_name === username) ?? (data.length === 1 ? data[0] : null);
}

export const POST = openRoute(async ({ request, ...context }) => {
  const { username, password } = await readJson(request, loginSchema);
  const account = pseudonymize(username.toLowerCase());
  const accountIp = pseudonymize(`${username.toLowerCase()}|${context.ip}`);

  // ยิงพร้อมกันเพื่อรอฐานข้อมูลรอบเดียว
  // ตัวนับ IP นับทุกครั้ง ส่วนตัวนับบัญชีนับเฉพาะครั้งที่ผิด (ด้านล่าง) คนอื่นจึงล็อกบัญชีเราไม่ได้
  const [ipAllowed, accountIpLocked, accountLocked, user] = await Promise.all([
    allow(LIMITS.loginIp, pseudonymize(context.ip)),
    isExhausted(LIMITS.loginAccountIp, accountIp),
    isExhausted(LIMITS.loginAccount, account),
    findUser(username),
  ]);

  if (!ipAllowed || accountIpLocked || accountLocked) {
    audit('login_rate_limited', context, null, { account });
    throw tooManyRequests(LIMITS.loginIp);
  }

  if (!(await verifyPassword(password, user?.password)) || !user) {
    await Promise.all([recordFailure(LIMITS.loginAccountIp, accountIp), recordFailure(LIMITS.loginAccount, account)]);
    audit('login_failed', context, user?.users_id ?? null, { account });
    throw new HttpError(401, 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง');
  }

  // บอกหลังรหัสผ่านถูกเท่านั้น คนอื่นจึงใช้เช็กสถานะบัญชีไม่ได้
  if (!user.is_active) {
    audit('login_suspended', context, user.users_id);
    throw new HttpError(403, 'บัญชีนี้ถูกระงับ ติดต่อผู้ดูแลระบบ');
  }

  await Promise.all([createSession(user.users_id), reset(LIMITS.loginAccountIp, accountIp)]);
  if (needsRehash(user.password)) {
    after(async () => {
      // เทียบ hash เดิมด้วย กันทับรหัสผ่านที่เพิ่งเปลี่ยน
      const { error: rehashError } = await supabase
        .from('users')
        .update({ password: await hashPassword(password) })
        .eq('users_id', user.users_id)
        .eq('password', user.password);
      if (rehashError) console.error(JSON.stringify({ requestId: context.requestId, rehashFailed: rehashError.message }));
    });
  }
  audit('login_success', context, user.users_id);
  return NextResponse.json({ success: true });
});
