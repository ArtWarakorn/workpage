import { NextResponse } from 'next/server';
import { audit } from '@/lib/audit';
import { pseudonymize } from '@/lib/crypto';
import { HttpError, openRoute, readJson, tooManyRequests } from '@/lib/http';
import { verifyPassword } from '@/lib/password';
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
    supabase.from('users').select('users_id, password').eq('users_name', username).maybeSingle(),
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

  await createSession(user.users_id);
  audit('login_success', context, user.users_id);
  return NextResponse.json({ success: true });
});
