import { NextResponse } from 'next/server';
import { audit } from '@/lib/audit';
import { getErrorCode } from '@/lib/errors';
import { HttpError, readJson, userRoute } from '@/lib/http';
import { supabase } from '@/lib/supabase';
import { validateSchedule } from '@/lib/time';
import { scheduleSchema } from '@/lib/validation';
import type { z } from 'zod';

/** ตรวจเวลาทับฝั่ง server ด้วย เพราะการตรวจใน browser ข้ามได้ */
async function assertNoClash(userId: number, schedule: z.infer<typeof scheduleSchema>, excludeSubjectId?: string) {
  const { data, error } = await supabase.from('enroll').select('*').eq('users_id', userId);
  if (error) throw error;
  const problem = validateSchedule(
    data,
    { day: schedule.enroll_day, startTime: schedule.start_time, endTime: schedule.end_time },
    excludeSubjectId,
  );
  if (problem) throw new HttpError(409, problem);
}

export const GET = userRoute(async ({ userId }) => {
  const { data, error } = await supabase
    .from('enroll')
    .select('*, subject(subject_name, subject_detail)')
    .eq('users_id', userId);
  if (error) throw error;
  return NextResponse.json(data);
});

export const POST = userRoute(async ({ request, userId }) => {
  const schedule = await readJson(request, scheduleSchema);
  await assertNoClash(userId, schedule);

  const { data, error } = await supabase
    .from('enroll')
    .insert({ users_id: userId, ...schedule })
    .select()
    .single();

  // WP002 = trigger ในฐานข้อมูลเจอเวลาทับ (กรณีส่งพร้อมกันจนตรวจฝั่ง server ไม่ทัน)
  if (getErrorCode(error) === 'WP002') throw new HttpError(409, 'เวลาทับกับวิชาอื่นในตาราง');
  // primary key คือ (users_id, subject_id)
  if (getErrorCode(error) === '23505') throw new HttpError(409, 'มีวิชานี้ในตารางแล้ว');
  if (getErrorCode(error) === '23503') throw new HttpError(400, 'ไม่พบวิชานี้');
  if (error) throw error;
  return NextResponse.json(data);
});

export const PATCH = userRoute(async ({ request, userId }) => {
  const schedule = await readJson(request, scheduleSchema);
  await assertNoClash(userId, schedule, schedule.subject_id);

  const { subject_id, ...changes } = schedule;
  const { data, error } = await supabase
    .from('enroll')
    .update(changes)
    .eq('users_id', userId)
    .eq('subject_id', subject_id)
    .select()
    .maybeSingle();

  if (getErrorCode(error) === 'WP002') throw new HttpError(409, 'เวลาทับกับวิชาอื่นในตาราง');
  if (error) throw error;
  if (!data) throw new HttpError(404, 'ไม่พบวิชานี้ในตาราง');
  return NextResponse.json(data);
});

export const DELETE = userRoute(async ({ userId, ...context }) => {
  const { error } = await supabase.from('enroll').delete().eq('users_id', userId);
  if (error) throw error;
  audit('timetable_cleared', context, userId);
  return NextResponse.json({ success: true });
});
