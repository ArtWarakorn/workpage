import { NextResponse, type NextRequest } from 'next/server';
import { getErrorMessage } from '@/lib/errors';
import { requireUser } from '@/lib/session';
import { supabase } from '@/lib/supabase';

interface WorkBody {
  subject_id?: string;
  users_id?: number | string;
  work_title?: string;
  work_date_end?: string | null;
  work_detail?: string | null;
  work_status?: boolean;
}

// GET /api/work?userId=123&subjectId=CSCXXX
export async function GET(request: NextRequest) {
  const subjectId = request.nextUrl.searchParams.get('subjectId');
  const userIdParam = request.nextUrl.searchParams.get('userId');

  if (!userIdParam) return NextResponse.json({ error: 'userId required' }, { status: 400 });

  try {
    const { userId, denied } = await requireUser(userIdParam);
    if (denied) return denied;

    let query = supabase
      .from('work')
      .select('*, subject:subject_id (subject_name)')
      .eq('users_id', userId);
    if (subjectId) query = query.eq('subject_id', subjectId);

    const { data, error } = await query.order('work_date_end', { ascending: true });
    if (!error) return NextResponse.json(data);

    // Fallback in case join relation is not configured in Supabase
    let fallback = supabase.from('work').select('*').eq('users_id', userId);
    if (subjectId) fallback = fallback.eq('subject_id', subjectId);

    const fallbackRes = await fallback.order('work_date_end', { ascending: true });
    if (fallbackRes.error) throw fallbackRes.error;
    return NextResponse.json(fallbackRes.data);
  } catch (err) {
    return NextResponse.json({ error: getErrorMessage(err) }, { status: 500 });
  }
}

// POST /api/work — insert new work
export async function POST(request: NextRequest) {
  try {
    const body: WorkBody = await request.json();
    const { userId, denied } = await requireUser(body.users_id ?? '');
    if (denied) return denied;

    const title = body.work_title?.trim();
    if (!body.subject_id || !title) {
      return NextResponse.json({ error: 'subject_id and work_title required' }, { status: 400 });
    }

    const { data, error } = await supabase
      .from('work')
      .insert({
        subject_id: body.subject_id,
        users_id: userId,
        work_title: title,
        work_date_end: body.work_date_end || null,
        work_detail: body.work_detail || null,
        work_status: body.work_status ?? false,
      })
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json(data, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: getErrorMessage(err) }, { status: 500 });
  }
}
