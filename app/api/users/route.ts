import bcrypt from 'bcryptjs';
import { NextResponse, type NextRequest } from 'next/server';
import { getErrorCode, getErrorMessage } from '@/lib/errors';
import { supabase } from '@/lib/supabase';

const MAX_INT4 = 2147483647;

interface RegisterBody {
  users_id?: unknown;
  users_name?: unknown;
  password?: unknown;
  users_profile_url?: unknown;
}

export async function POST(request: NextRequest) {
  try {
    const body: RegisterBody = await request.json();
    const id = String(body.users_id ?? '').trim();
    const name = typeof body.users_name === 'string' ? body.users_name.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const profileUrl = typeof body.users_profile_url === 'string' ? body.users_profile_url : '';

    if (!/^\d+$/.test(id) || Number(id) < 1 || Number(id) > MAX_INT4) {
      return NextResponse.json({ error: 'รหัสนักศึกษาต้องเป็นตัวเลข' }, { status: 400 });
    }
    if (!name || !password) {
      return NextResponse.json({ error: 'กรุณากรอกชื่อผู้ใช้และรหัสผ่าน' }, { status: 400 });
    }

    // login ค้นด้วย users_name จึงห้ามซ้ำ (ตารางไม่มี unique constraint)
    const { data: sameName, error: lookupError } = await supabase
      .from('users')
      .select('users_id')
      .eq('users_name', name)
      .limit(1);
    if (lookupError) throw lookupError;
    if (sameName.length > 0) {
      return NextResponse.json({ error: 'ชื่อผู้ใช้นี้ถูกใช้แล้ว' }, { status: 409 });
    }

    const { error } = await supabase.from('users').insert({
      users_id: Number(id),
      users_name: name,
      password: await bcrypt.hash(password, 10),
      users_profile_url: profileUrl || null,
    });
    if (error) throw error;

    return NextResponse.json({ success: true }, { status: 201 });
  } catch (err) {
    if (getErrorCode(err) === '23505') {
      return NextResponse.json({ error: 'รหัสนักศึกษานี้สมัครแล้ว' }, { status: 409 });
    }
    return NextResponse.json({ error: getErrorMessage(err) }, { status: 500 });
  }
}
