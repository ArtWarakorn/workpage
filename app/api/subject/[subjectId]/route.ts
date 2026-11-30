import { NextResponse, type NextRequest } from 'next/server';
import { getErrorMessage } from '@/lib/errors';
import { supabase } from '@/lib/supabase';

// GET /api/subject/[subjectId]
export async function GET(_request: NextRequest, { params }: { params: Promise<{ subjectId: string }> }) {
  try {
    const { subjectId } = await params;

    const { data, error } = await supabase
      .from('subject')
      .select('subject_id, subject_name, subject_detail')
      .eq('subject_id', subjectId)
      .maybeSingle();

    if (error) throw error;
    if (!data) return NextResponse.json({ error: 'ไม่พบวิชานี้' }, { status: 404 });
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json({ error: getErrorMessage(err) }, { status: 500 });
  }
}
