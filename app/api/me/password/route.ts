import { NextResponse } from 'next/server';
import { audit } from '@/lib/audit';
import { HttpError, readJson, tooManyRequests, userRoute } from '@/lib/http';
import { hashPassword, verifyPassword } from '@/lib/password';
import { LIMITS, allow } from '@/lib/rateLimit';
import { createSession, revokeAllSessions } from '@/lib/session';
import { supabase } from '@/lib/supabase';
import { changePasswordSchema } from '@/lib/validation';

export const POST = userRoute(async ({ request, userId, ...context }) => {
  const body = await readJson(request, changePasswordSchema);
  if (!(await allow(LIMITS.password, String(userId)))) throw tooManyRequests(LIMITS.password);

  const { data, error } = await supabase.from('users').select('password').eq('users_id', userId).single();
  if (error) throw error;

  if (!(await verifyPassword(body.current_password, data.password))) {
    audit('password_change_failed', context, userId);
    throw new HttpError(400, 'รหัสผ่านปัจจุบันไม่ถูกต้อง');
  }

  const { error: updateError } = await supabase
    .from('users')
    .update({ password: await hashPassword(body.new_password) })
    .eq('users_id', userId);
  if (updateError) throw updateError;

  // ออกจากระบบทุกเครื่อง แล้วออก session ใหม่ให้เครื่องนี้
  await revokeAllSessions(userId);
  await createSession(userId);
  audit('password_changed', context, userId);
  return NextResponse.json({ success: true });
});
