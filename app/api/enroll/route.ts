import { NextResponse, type NextRequest } from 'next/server';
import { getErrorCode, getErrorMessage } from '@/lib/errors';
import { requireUser } from '@/lib/session';
import { supabase } from '@/lib/supabase';
import { isValidTime, toMinutes } from '@/lib/time';
import { isDay } from '@/types/models';

interface EnrollBody {
  userId?: number | string;
  subject_id?: string;
  enroll_day?: string;
  start_time?: string;
  end_time?: string;
}

function parseSchedule(body: EnrollBody) {
  const { subject_id, enroll_day, start_time, end_time } = body;
  if (!subject_id || !isDay(enroll_day) || !isValidTime(start_time) || !isValidTime(end_time)) return null;
  if (toMinutes(end_time) <= toMinutes(start_time)) return null;
  return { subject_id, enroll_day, start_time, end_time };
}

export async function GET(request: NextRequest) {
  const userIdParam = request.nextUrl.searchParams.get('userId');
  if (!userIdParam) return NextResponse.json({ error: 'userId required' }, { status: 400 });

  try {
    const { userId, denied } = await requireUser(userIdParam);
    if (denied) return denied;

    const { data, error } = await supabase
      .from('enroll')
      .select('*, subject(subject_name, subject_detail)')
      .eq('users_id', userId);

    if (error) throw error;
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json({ error: getErrorMessage(err) }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body: EnrollBody = await request.json();
    const { userId, denied } = await requireUser(body.userId ?? '');
    if (denied) return denied;

    const schedule = parseSchedule(body);
    if (!schedule) return NextResponse.json({ error: 'ข้อมูลวิชาหรือเวลาไม่ถูกต้อง' }, { status: 400 });

    const { data, error } = await supabase
      .from('enroll')
      .insert({ users_id: userId, ...schedule })
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json(data);
  } catch (err) {
    // primary key คือ (users_id, subject_id)
    if (getErrorCode(err) === '23505') {
      return NextResponse.json({ error: 'มีวิชานี้ในตารางแล้ว' }, { status: 409 });
    }
    return NextResponse.json({ error: getErrorMessage(err) }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body: EnrollBody = await request.json();
    const { userId, denied } = await requireUser(body.userId ?? '');
    if (denied) return denied;

    const schedule = parseSchedule(body);
    if (!schedule) return NextResponse.json({ error: 'ข้อมูลวิชาหรือเวลาไม่ถูกต้อง' }, { status: 400 });

    const { subject_id, ...changes } = schedule;
    const { data, error } = await supabase
      .from('enroll')
      .update(changes)
      .eq('users_id', userId)
      .eq('subject_id', subject_id)
      .select()
      .maybeSingle();

    if (error) throw error;
    if (!data) return NextResponse.json({ error: 'ไม่พบวิชานี้ในตาราง' }, { status: 404 });
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json({ error: getErrorMessage(err) }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const userIdParam = request.nextUrl.searchParams.get('userId');
  if (!userIdParam) return NextResponse.json({ error: 'userId required' }, { status: 400 });

  try {
    const { userId, denied } = await requireUser(userIdParam);
    if (denied) return denied;

    const { error } = await supabase.from('enroll').delete().eq('users_id', userId);

    if (error) throw error;
    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json({ error: getErrorMessage(err) }, { status: 500 });
  }
}
