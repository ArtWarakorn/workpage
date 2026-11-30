import { NextResponse } from 'next/server';
import { HttpError, parse, readJson, userRoute } from '@/lib/http';
import { supabase } from '@/lib/supabase';
import { workIdSchema, workStatusSchema } from '@/lib/validation';

type Params = { workId: string };

// เฉพาะงานของตัวเอง: งานคนอื่นตอบ 404 เหมือนไม่มีอยู่
export const PATCH = userRoute<Params>(async ({ request, params, userId }) => {
  const workId = parse(workIdSchema, params.workId);
  const { work_status } = await readJson(request, workStatusSchema);

  const { data, error } = await supabase
    .from('work')
    .update({ work_status })
    .eq('work_id', workId)
    .eq('users_id', userId)
    .select()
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
