import type { Enrollment } from '@/types/models';

export const SLOT_MINUTES = 30;
const DEFAULT_RANGE = { start: 9 * 60, end: 17 * 60 };

/** "09:30" หรือ "09:30:00" → 570 */
export function toMinutes(time: string): number {
  const [h = 0, m = 0] = time.split(':').map(Number);
  return h * 60 + m;
}

/** 570 → "09.30" */
export function formatSlot(minutes: number): string {
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}.${String(minutes % 60).padStart(2, '0')}`;
}

/** "09:30:00" → "09:30" */
export function shortTime(time: string | null): string {
  return time?.substring(0, 5) ?? '';
}

/** "09:30" → "09:30:00" สำหรับคอลัมน์ time ของ Postgres */
export function toSqlTime(time: string): string {
  return time.length === 5 ? `${time}:00` : time;
}

export function isValidTime(value: unknown): value is string {
  return typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(value);
}

/** ช่วงเวลาที่ตารางต้องแสดง ปัดให้ลงช่องครึ่งชั่วโมง */
export function getGridRange(enrollments: Enrollment[]): { start: number; end: number } {
  let start = Infinity;
  let end = -Infinity;
  for (const e of enrollments) {
    if (!e.start_time || !e.end_time) continue;
    start = Math.min(start, toMinutes(e.start_time));
    end = Math.max(end, toMinutes(e.end_time));
  }
  if (start >= end) return DEFAULT_RANGE;
  return {
    start: Math.floor(start / SLOT_MINUTES) * SLOT_MINUTES,
    end: Math.ceil(end / SLOT_MINUTES) * SLOT_MINUTES,
  };
}

/** คืนข้อความ error ถ้าช่วงเวลาใช้ไม่ได้ หรือ null ถ้าใช้ได้ */
export function validateSchedule(
  enrollments: Enrollment[],
  schedule: { day: string; startTime: string; endTime: string },
  excludeSubjectId?: string,
): string | null {
  if (!isValidTime(schedule.startTime) || !isValidTime(schedule.endTime)) {
    return 'กรุณาระบุเวลาเริ่มและเวลาออก';
  }
  const start = toMinutes(schedule.startTime);
  const end = toMinutes(schedule.endTime);
  if (end <= start) return 'เวลาออกต้องมากกว่าเวลาเริ่ม';

  const clash = enrollments.find((e) => {
    if (e.enroll_day !== schedule.day || !e.start_time || !e.end_time) return false;
    if (e.subject_id === excludeSubjectId) return false;
    return start < toMinutes(e.end_time) && end > toMinutes(e.start_time);
  });
  return clash ? `เวลาทับกับวิชา ${clash.subject_id}` : null;
}
