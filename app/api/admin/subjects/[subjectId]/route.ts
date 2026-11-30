import { NextResponse } from 'next/server';
import { audit } from '@/lib/audit';
import { getErrorCode } from '@/lib/errors';
import { HttpError, adminRoute, parse, readJson } from '@/lib/http';
import { supabase } from '@/lib/supabase';
import { editSubjectSchema, subjectIdSchema } from '@/lib/validation';

type Params = { subjectId: string };

export const PATCH = adminRoute<Params>(async ({ request, params, userId, requestId, ip }) => {
  const subjectId = parse(subjectIdSchema, params.subjectId);
  const body = await readJson(request, editSubjectSchema);

  const { data, error } = await supabase
    .from('subject')
    .update({ ...body, subject_detail: body.subject_detail || null })
    .eq('subject_id', subjectId)
    .select('subject_id')
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new HttpError(404, 'ไม่พบวิชานี้');

  audit('admin_subject_updated', { requestId, ip }, userId, { subjectId });
  return NextResponse.json({ success: true });
});

export const DELETE = adminRoute<Params>(async ({ params, userId, requestId, ip }) => {
  const subjectId = parse(subjectIdSchema, params.subjectId);

  const { data, error } = await supabase
    .from('subject')
    .delete()
    .eq('subject_id', subjectId)
    .select('subject_id')
    .maybeSingle();
  // foreign key จาก enroll และ work กันไม่ให้ข้อมูลนักศึกษาหายตาม
  if (getErrorCode(error) === '23503') throw new HttpError(409, 'ลบไม่ได้ มีนักศึกษาใช้วิชานี้อยู่');
  if (error) throw error;
  if (!data) throw new HttpError(404, 'ไม่พบวิชานี้');

  audit('admin_subject_deleted', { requestId, ip }, userId, { subjectId });
  return NextResponse.json({ success: true });
});
