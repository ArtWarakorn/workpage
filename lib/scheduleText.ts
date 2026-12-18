import { DAYS, DAY_TH, isDay, type Enrollment } from '@/types/models';
import { shortTime, toMinutes } from './time';

const dayOrder = (day: string | null) => (isDay(day) ? DAYS.indexOf(day) : DAYS.length);
const dayLabel = (day: string | null) => (isDay(day) ? `วัน${DAY_TH[day]}` : 'ไม่ระบุวัน');

/** ตารางเรียนเป็นข้อความสำหรับวางในแชท: รหัสวิชา ชื่อวิชา | วันและเวลา เรียงตามวันแล้วตามเวลาเริ่ม */
export function scheduleToText(enrollments: Enrollment[], userName: string): string {
  const rows = [...enrollments].sort(
    (a, b) =>
      dayOrder(a.enroll_day) - dayOrder(b.enroll_day) ||
      toMinutes(a.start_time ?? '99:99') - toMinutes(b.start_time ?? '99:99') ||
      a.subject_id.localeCompare(b.subject_id),
  );

  const lines = rows.map((e) => {
    const name = e.subject?.subject_name ? ` ${e.subject.subject_name}` : '';
    const time = e.start_time && e.end_time ? ` ${shortTime(e.start_time)}-${shortTime(e.end_time)}` : '';
    return `• ${e.subject_id}${name} | ${dayLabel(e.enroll_day)}${time}`;
  });
  return [`ตารางเรียนของ ${userName} (${rows.length} วิชา)`, '', ...lines].join('\n');
}

/** คัดลอกข้อความ ถ้า browser ไม่มี Clipboard API (เปิดผ่าน http เช่น IP ในวง LAN) ใช้วิธีเลือกข้อความแทน */
export async function copyText(text: string, fallback: HTMLTextAreaElement | null): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    if (!fallback) return false;
    fallback.select();
    return document.execCommand('copy');
  }
}
