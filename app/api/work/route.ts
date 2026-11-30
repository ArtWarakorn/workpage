import { NextResponse } from 'next/server';
import { todayInThailand } from '@/lib/deadline';
import { getErrorCode } from '@/lib/errors';
import { HttpError, parse, readJson, userRoute } from '@/lib/http';
import { supabase } from '@/lib/supabase';
import { newWorkSchema, subjectIdSchema } from '@/lib/validation';

// GET /api/work?subjectId=CSCXXX (ไม่ระบุ = ทุกวิชา)
export const GET = userRoute(async ({ request, userId }) => {
  const subjectId = request.nextUrl.searchParams.get('subjectId');

  let query = supabase.from('work').select('*, subject:subject_id (subject_name)').eq('users_id', userId);
  if (subjectId) query = query.eq('subject_id', parse(subjectIdSchema, subjectId));

  const { data, error } = await query.order('work_date_end', { ascending: true });
  if (error) throw error;
  return NextResponse.json(data);
});

export const POST = userRoute(async ({ request, userId }) => {
  const body = await readJson(request, newWorkSchema);

  const { data, error } = await supabase
    .from('work')
    .insert({
      ...body,
      work_detail: body.work_detail || null,
      // ค่าเริ่มต้นในฐานข้อมูลเป็นวันที่ UTC ซึ่งช้าไปหนึ่งวันในช่วง 00:00-07:00 ของไทย
      work_date_start: todayInThailand(),
      users_id: userId,
    })
    .select()
    .single();

  if (getErrorCode(error) === '23503') throw new HttpError(400, 'ไม่พบวิชานี้');
  if (error) throw error;
  return NextResponse.json(data, { status: 201 });
});
