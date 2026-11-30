import bcrypt from 'bcryptjs';
import { NextResponse, type NextRequest } from 'next/server';
import { encryptId } from '@/lib/encryptId';
import { getErrorMessage } from '@/lib/errors';
import { supabase } from '@/lib/supabase';

export async function POST(request: NextRequest) {
  try {
    const body: { username?: unknown; password?: unknown } = await request.json();
    const { username, password } = body;

    if (typeof username !== 'string' || typeof password !== 'string' || !username || !password) {
      return NextResponse.json({ error: 'กรุณากรอกชื่อผู้ใช้และรหัสผ่าน' }, { status: 400 });
    }

    const { data, error } = await supabase
      .from('users')
      .select('users_id, password')
      .eq('users_name', username)
      .maybeSingle();

    if (error) throw error;
    if (!data || !(await bcrypt.compare(password, data.password))) {
      return NextResponse.json({ error: 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง' }, { status: 401 });
    }

    const encryptedId = encryptId(data.users_id);

    const response = NextResponse.json({ encryptedId });
    response.cookies.set('session', encryptedId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7, // 7 วัน
    });
    return response;
  } catch (err) {
    return NextResponse.json({ error: getErrorMessage(err) }, { status: 500 });
  }
}
