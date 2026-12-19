import { NextResponse, after } from 'next/server';
import { audit } from '@/lib/audit';
import { pseudonymize } from '@/lib/crypto';
import { HttpError, openRoute, readJson, tooManyRequests } from '@/lib/http';
import { hashPassword, needsRehash, verifyPassword } from '@/lib/password';
import { LIMITS, allow, refund } from '@/lib/rateLimit';
import { createSession, releasePushFromOthers } from '@/lib/session';
import { supabase } from '@/lib/supabase';
import { loginSchema } from '@/lib/validation';

async function findUser(username: string) {
  if (username.includes('*')) return null;
  const pattern = username.replace(/[\\%_]/g, '\\$&');
  const { data, error } = await supabase
    .from('users')
    .select('users_id, users_name, password, is_active')
    .ilike('users_name', pattern)
    .limit(2);
  if (error) throw error;
  return data.find((u) => u.users_name === username) ?? (data.length === 1 ? data[0] : null);
}

export const POST = openRoute(async ({ request, ...context }) => {
  const { username, password, push_endpoint } = await readJson(request, loginSchema);
  const account = pseudonymize(username.toLowerCase());

  const [ipAllowed, ipTotalAllowed, user] = await Promise.all([
    allow(LIMITS.loginIp, pseudonymize(context.ip)),
    allow(LIMITS.loginIpTotal, pseudonymize(context.ip)),
    findUser(username),
  ]);
  if (!ipAllowed || !ipTotalAllowed) {
    audit('login_rate_limited', context, null, { account });
    throw tooManyRequests(LIMITS.loginIp);
  }

  const subject = pseudonymize(user ? `id:${user.users_id}` : `name:${username.toLowerCase()}`);
  const subjectIp = pseudonymize(`${subject}|${context.ip}`);
  const [accountIpAllowed, accountAllowed] = await Promise.all([
    allow(LIMITS.loginAccountIp, subjectIp),
    allow(LIMITS.loginAccount, subject),
  ]);
  if (!accountIpAllowed || !accountAllowed) {
    audit('login_rate_limited', context, null, { account });
    throw tooManyRequests(LIMITS.loginAccount);
  }

  if (!(await verifyPassword(password, user?.password)) || !user) {
    audit('login_failed', context, user?.users_id ?? null, { account });
    throw new HttpError(401, 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง');
  }

  after(() =>
    Promise.all([
      refund(LIMITS.loginIp, pseudonymize(context.ip)),
      refund(LIMITS.loginAccountIp, subjectIp),
      refund(LIMITS.loginAccount, subject),
    ]),
  );

  // บอกหลังรหัสผ่านถูกเท่านั้น คนอื่นจึงใช้เช็กสถานะบัญชีไม่ได้
  if (!user.is_active) {
    audit('login_suspended', context, user.users_id);
    throw new HttpError(403, 'บัญชีนี้ถูกระงับ ติดต่อผู้ดูแลระบบ');
  }

  const previousOwner = push_endpoint ? await releasePushFromOthers(push_endpoint, user.users_id) : null;
  if (previousOwner !== null) audit('push_unsubscribed', context, previousOwner);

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
  return NextResponse.json({ success: true, push_released: previousOwner !== null });
});
