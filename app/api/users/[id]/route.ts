import { NextResponse, type NextRequest } from 'next/server';
import { getErrorMessage } from '@/lib/errors';
import { requireUser } from '@/lib/session';
import { supabase } from '@/lib/supabase';

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const { userId, denied } = await requireUser(id);
    if (denied) return denied;

    const { data, error } = await supabase
      .from('users')
      .select('users_id, users_name, users_profile_url')
      .eq('users_id', userId)
      .maybeSingle();

    if (error) throw error;
    if (!data) return NextResponse.json({ error: 'ไม่พบผู้ใช้' }, { status: 404 });
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json({ error: getErrorMessage(err) }, { status: 500 });
  }
}
