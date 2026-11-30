import { NextResponse } from 'next/server';
import { getErrorMessage } from '@/lib/errors';
import { supabase } from '@/lib/supabase';

// อ่านจากฐานข้อมูลทุกครั้ง ไม่ให้ถูก prerender ตอน build
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const { data, error } = await supabase
      .from('subject')
      .select('*')
      .order('subject_id', { ascending: true });

    if (error) throw error;
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json({ error: getErrorMessage(err) }, { status: 500 });
  }
}
