import { NextResponse } from 'next/server';
import { audit, type AuditContext, type AuditEvent } from '@/lib/audit';
import { getErrorCode } from '@/lib/errors';
import { HttpError, adminRoute, parse, readJson, tooManyRequests } from '@/lib/http';
import { verifyPassword } from '@/lib/password';
import { LIMITS, allow } from '@/lib/rateLimit';
import { revokeAllSessions } from '@/lib/session';
import { supabase } from '@/lib/supabase';
import type { Role } from '@/types/models';
import { adminUserActionSchema, userIdSchema } from '@/lib/validation';

/** ให้ admin ยืนยันรหัสผ่านตัวเองก่อนเปลี่ยนสิทธิ์ กันคนมาใช้เครื่องที่เปิดค้างไว้ */
async function confirmPassword(adminId: number, password: string, context: AuditContext) {
  if (!(await allow(LIMITS.password, String(adminId)))) throw tooManyRequests(LIMITS.password);
  const { data, error } = await supabase.from('users').select('password').eq('users_id', adminId).single();
  if (error) throw error;
  if (!(await verifyPassword(password, data.password))) {
    audit('password_change_failed', context, adminId, { reason: 'admin_confirm' });
    throw new HttpError(400, 'รหัสผ่านของคุณไม่ถูกต้อง');
  }
}

async function updateUser(targetId: number, changes: { role?: Role; is_active?: boolean }) {
  const { data, error } = await supabase
    .from('users')
    .update(changes)
    .eq('users_id', targetId)
    .select('users_id')
    .maybeSingle();
  // trigger keep_one_admin
  if (getErrorCode(error) === 'WP001') throw new HttpError(409, 'ต้องมีผู้ดูแลระบบที่ใช้งานได้อย่างน้อยหนึ่งคน');
  if (error) throw error;
  if (!data) throw new HttpError(404, 'ไม่พบผู้ใช้');
}

export const PATCH = adminRoute<{ id: string }>(async ({ request, params, userId, requestId, ip }) => {
  const context = { requestId, ip };
  const targetId = parse(userIdSchema, params.id);
  const body = await readJson(request, adminUserActionSchema);

  if (targetId === userId) throw new HttpError(409, 'แก้สิทธิ์หรือสถานะของตัวเองไม่ได้');

  let event: AuditEvent;
  if (body.action === 'role') {
    await confirmPassword(userId, body.password, context);
    await updateUser(targetId, { role: body.role });
    event = 'admin_role_changed';
  } else if (body.action === 'active') {
    await updateUser(targetId, { is_active: body.is_active });
    event = body.is_active ? 'admin_user_restored' : 'admin_user_suspended';
  } else {
    event = 'admin_sessions_revoked';
  }

  // บันทึกก่อนตัด session: ถ้าขั้นถัดไปพลาด การเปลี่ยนสิทธิ์ยังมีหลักฐาน
  audit(event, context, userId, { target: targetId, ...(body.action === 'role' && { role: body.role }) });
  await revokeAllSessions(targetId);

  return NextResponse.json({ success: true });
});
