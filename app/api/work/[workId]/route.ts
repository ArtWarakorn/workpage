import { NextResponse } from 'next/server';
import { z } from 'zod';
import { HttpError, parse, readJson, userRoute } from '@/lib/http';
import { supabase } from '@/lib/supabase';
import { editWorkSchema, workIdSchema, workStatusSchema } from '@/lib/validation';

type Params = { workId: string };

/** body มี work_status = เปลี่ยนสถานะ นอกนั้น = แก้หัวข้อ วันส่ง รายละเอียด (schema แต่ละแบบไม่รับ field อื่น) */
function parseChange(body: unknown) {
  if (typeof body === 'object' && body !== null && 'work_status' in body) return parse(workStatusSchema, body);
  const edit = parse(editWorkSchema, body);
  return { ...edit, work_detail: edit.work_detail?.trim() || null };
}

// เฉพาะงานของตัวเอง: งานคนอื่นตอบ 404 เหมือนไม่มีอยู่
export const PATCH = userRoute<Params>(async ({ request, params, userId }) => {
  const workId = parse(workIdSchema, params.workId);
  const change = parseChange(await readJson(request, z.unknown()));

  const { data, error } = await supabase
    .from('work')
    .update(change)
    .eq('work_id', workId)
    .eq('users_id', userId)
    .select('*, subject:subject_id (subject_name)')
    .maybeSingle();

  if (error) throw error;
  if (!data) throw new HttpError(404, 'ไม่พบงานนี้');
  return NextResponse.json(data);
});

export const DELETE = userRoute<Params>(async ({ params, userId }) => {
  const { data, error } = await supabase
    .from('work')
    .delete()
    .eq('work_id', parse(workIdSchema, params.workId))
    .eq('users_id', userId)
    .select('work_id');

  if (error) throw error;
  if (data.length === 0) throw new HttpError(404, 'ไม่พบงานนี้');
  return NextResponse.json({ success: true });
});
