import { NextResponse } from 'next/server';
import { audit } from '@/lib/audit';
import { getErrorCode } from '@/lib/errors';
import { HttpError, readJson, tooManyRequests, userRoute } from '@/lib/http';
import { verifyPassword } from '@/lib/password';
import { LIMITS, allow } from '@/lib/rateLimit';
import { supabase } from '@/lib/supabase';
import { changeUsernameSchema, isPersonalPassword } from '@/lib/validation';

const DUPLICATE = 'ชื่อผู้ใช้นี้ถูกใช้แล้ว';

// เปลี่ยนชื่อผู้ใช้ (ชื่อนี้ใช้ตอน login จึงต้องยืนยันรหัสผ่าน)
export const PATCH = userRoute(async ({ request, userId, ...context }) => {
  const body = await readJson(request, changeUsernameSchema);
  if (!(await allow(LIMITS.password, String(userId)))) throw tooManyRequests(LIMITS.password);

  const { data, error } = await supabase.from('users').select('password, users_name').eq('users_id', userId).single();
  if (error) throw error;

  if (!(await verifyPassword(body.current_password, data.password))) {
    audit('password_change_failed', context, userId);
    throw new HttpError(400, 'รหัสผ่านปัจจุบันไม่ถูกต้อง');
  }

  if (body.users_name === data.users_name) return NextResponse.json({ users_name: data.users_name });

  // ตอนสมัครห้ามรหัสผ่านมีชื่อผู้ใช้อยู่ข้างใน ตอนเปลี่ยนชื่อจึงตรวจแบบเดียวกัน
  if (isPersonalPassword(body.current_password, userId, body.users_name)) {
    throw new HttpError(400, 'รหัสผ่านของคุณมีชื่อผู้ใช้ใหม่อยู่ข้างใน กรุณาเลือกชื่ออื่นหรือเปลี่ยนรหัสผ่านก่อน');
  }

  // ชื่อซ้ำแบบไม่สนตัวพิมพ์เล็กใหญ่ (ยกเว้นตัวเอง เช่น art → Art)
  const pattern = body.users_name.replace(/[\\%_]/g, '\\$&');
  const { data: sameName, error: lookupError } = await supabase
    .from('users')
    .select('users_id')
    .ilike('users_name', pattern)
    .neq('users_id', userId)
    .limit(1);
  if (lookupError) throw lookupError;
  if (sameName.length > 0) throw new HttpError(409, DUPLICATE);

  const { error: updateError } = await supabase
    .from('users')
    .update({ users_name: body.users_name })
    .eq('users_id', userId);
  // ชนกับคนที่เปลี่ยนชื่อพร้อมกัน: unique index users_name_unique_idx กันไว้
  if (updateError) throw getErrorCode(updateError) === '23505' ? new HttpError(409, DUPLICATE) : updateError;

  audit('username_changed', context, userId);
  return NextResponse.json({ users_name: body.users_name });
});
