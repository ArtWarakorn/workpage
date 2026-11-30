import { NextResponse } from 'next/server';
import { audit } from '@/lib/audit';
import { parse, userRoute } from '@/lib/http';
import { supabase } from '@/lib/supabase';
import { subjectIdSchema } from '@/lib/validation';

// DELETE /api/work/done?subjectId=CSCXXX — ลบงานที่เสร็จแล้วทั้งหมดของวิชานี้
export const DELETE = userRoute(async ({ request, userId, ...context }) => {
  const subjectId = parse(subjectIdSchema, request.nextUrl.searchParams.get('subjectId'));

  const { error } = await supabase
    .from('work')
    .delete()
    .eq('subject_id', subjectId)
    .eq('users_id', userId)
    .eq('work_status', true);

  if (error) throw error;
  audit('done_works_deleted', context, userId, { subjectId });
  return NextResponse.json({ success: true });
});
