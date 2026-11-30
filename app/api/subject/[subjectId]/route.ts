import { NextResponse } from 'next/server';
import { HttpError, parse, userRoute } from '@/lib/http';
import { supabase } from '@/lib/supabase';
import { subjectIdSchema } from '@/lib/validation';

export const GET = userRoute<{ subjectId: string }>(async ({ params }) => {
  const { data, error } = await supabase
    .from('subject')
    .select('subject_id, subject_name, subject_detail')
    .eq('subject_id', parse(subjectIdSchema, params.subjectId))
    .maybeSingle();

  if (error) throw error;
  if (!data) throw new HttpError(404, 'ไม่พบวิชานี้');
  return NextResponse.json(data);
});
