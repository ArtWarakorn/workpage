import { NextResponse, type NextRequest } from 'next/server';
import { getErrorMessage } from '@/lib/errors';
import { requireUser } from '@/lib/session';
import { supabase } from '@/lib/supabase';

// DELETE /api/work/done?subjectId=CSCXXX&userId=123 — delete ALL done works for a subject
export async function DELETE(request: NextRequest) {
  const subjectId = request.nextUrl.searchParams.get('subjectId');
  const userIdParam = request.nextUrl.searchParams.get('userId');

  if (!subjectId || !userIdParam) {
    return NextResponse.json({ error: 'subjectId and userId required' }, { status: 400 });
  }

  try {
    const { userId, denied } = await requireUser(userIdParam);
    if (denied) return denied;

    const { error } = await supabase
      .from('work')
      .delete()
      .eq('subject_id', subjectId)
      .eq('users_id', userId)
      .eq('work_status', true);

    if (error) throw error;
    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json({ error: getErrorMessage(err) }, { status: 500 });
  }
}
