import { NextResponse, type NextRequest } from 'next/server';
import { getErrorMessage } from '@/lib/errors';
import { requireUser } from '@/lib/session';
import { supabase } from '@/lib/supabase';

interface RouteContext {
  params: Promise<{ workId: string }>;
}

// PATCH /api/work/[workId] — toggle status (เฉพาะงานของตัวเอง)
export async function PATCH(request: NextRequest, { params }: RouteContext) {
  try {
    const { userId, denied } = await requireUser();
    if (denied) return denied;

    const { workId } = await params;
    const { work_status }: { work_status?: unknown } = await request.json();
    if (!/^\d+$/.test(workId) || typeof work_status !== 'boolean') {
      return NextResponse.json({ error: 'workId and work_status required' }, { status: 400 });
    }

    const { data, error } = await supabase
      .from('work')
      .update({ work_status })
      .eq('work_id', Number(workId))
      .eq('users_id', userId)
      .select()
      .maybeSingle();

    if (error) throw error;
    if (!data) return NextResponse.json({ error: 'ไม่พบงานนี้' }, { status: 404 });
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json({ error: getErrorMessage(err) }, { status: 500 });
  }
}

// DELETE /api/work/[workId] — delete one work (เฉพาะงานของตัวเอง)
export async function DELETE(_request: NextRequest, { params }: RouteContext) {
  try {
    const { userId, denied } = await requireUser();
    if (denied) return denied;

    const { workId } = await params;
    if (!/^\d+$/.test(workId)) {
      return NextResponse.json({ error: 'workId required' }, { status: 400 });
    }

    const { error } = await supabase
      .from('work')
      .delete()
      .eq('work_id', Number(workId))
      .eq('users_id', userId);

    if (error) throw error;
    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json({ error: getErrorMessage(err) }, { status: 500 });
  }
}
