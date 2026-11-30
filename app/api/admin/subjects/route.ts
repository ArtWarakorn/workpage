import { NextResponse } from 'next/server';
import { audit } from '@/lib/audit';
import { getErrorCode } from '@/lib/errors';
import { HttpError, adminRoute, readJson } from '@/lib/http';
import { supabase } from '@/lib/supabase';
import { newSubjectSchema } from '@/lib/validation';

export const POST = adminRoute(async ({ request, userId, requestId, ip }) => {
  const body = await readJson(request, newSubjectSchema);

  const { error } = await supabase.from('subject').insert({ ...body, subject_detail: body.subject_detail || null });
  if (getErrorCode(error) === '23505') throw new HttpError(409, 'มีรหัสวิชานี้แล้ว');
  if (error) throw error;

  audit('admin_subject_created', { requestId, ip }, userId, { subjectId: body.subject_id });
  return NextResponse.json({ success: true }, { status: 201 });
});
