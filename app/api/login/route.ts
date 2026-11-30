import { NextResponse, after } from 'next/server';
import { audit } from '@/lib/audit';
import { pseudonymize } from '@/lib/crypto';
import { HttpError, openRoute, readJson, tooManyRequests } from '@/lib/http';
import { hashPassword, needsRehash, verifyPassword } from '@/lib/password';
import { LIMITS, allow } from '@/lib/rateLimit';
import { createSession } from '@/lib/session';
import { supabase } from '@/lib/supabase';
import { loginSchema } from '@/lib/validation';

export const POST = openRoute(async ({ request, ...context }) => {
  const { username, password } = await readJson(request, loginSchema);
  const account = pseudonymize(username.toLowerCase());

  // ยิงพร้อมกันเพื่อรอฐานข้อมูลรอบเดียว
  const [ipAllowed, accountAllowed, { data: user, error }] = await Promise.all([
    allow(LIMITS.loginIp, pseudonymize(context.ip)),
    allow(LIMITS.loginAccount, account),
    supabase.from('users').select('users_id, password, is_active').eq('users_name', username).maybeSingle(),
  ]);

  if (!ipAllowed || !accountAllowed) {
    audit('login_rate_limited', context, null, { account });
    throw tooManyRequests(LIMITS.loginIp);
  }
  if (error) throw error;

  if (!(await verifyPassword(password, user?.password)) || !user) {
    audit('login_failed', context, user?.users_id ?? null, { account });
    throw new HttpError(401, 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง');
  }

  // บอกหลังรหัสผ่านถูกเท่านั้น คนอื่นจึงใช้เช็กสถานะบัญชีไม่ได้
  if (!user.is_active) {
    audit('login_suspended', context, user.users_id);
    throw new HttpError(403, 'บัญชีนี้ถูกระงับ ติดต่อผู้ดูแลระบบ');
  }

  await createSession(user.users_id);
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
