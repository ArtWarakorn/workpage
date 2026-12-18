import { DAYS, type Day } from '@/types/models';

const DAY_MS = 24 * 60 * 60 * 1000;

export type Urgency = 'overdue' | 'today' | 'soon' | 'upcoming' | 'nodate';

export interface Deadline {
  urgency: Urgency;
  diffDays: number | null;
  label: string;
}

/**
 * วันที่วันนี้ตามเวลาไทย (YYYY-MM-DD)
 * ระบุ timezone ตายตัว เพราะ server (UTC) กับ browser ต้องได้วันเดียวกัน ไม่งั้น hydration ไม่ตรง
 */
export function todayInThailand(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Bangkok',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

/** นาทีนับจากเที่ยงคืนตามเวลาไทย เช่น 13:05 → 785 */
export function nowMinutesInThailand(): number {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Bangkok',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date());
  const get = (type: 'hour' | 'minute') => Number(parts.find((p) => p.type === type)?.value ?? 0);
  return get('hour') * 60 + get('minute');
}

export function todayName(): Day {
  // getUTCDay: 0 = อาทิตย์ ส่วน DAYS เริ่มที่จันทร์
  const index = (new Date(`${todayInThailand()}T00:00:00Z`).getUTCDay() + 6) % 7;
  return DAYS[index] ?? 'Mon';
}

export function getDeadline(endDate: string | null): Deadline {
  const due = endDate ? Date.parse(`${endDate}T00:00:00Z`) : NaN;
  if (Number.isNaN(due)) return { urgency: 'nodate', diffDays: null, label: 'ไม่ระบุวันส่ง' };

  const diffDays = Math.round((due - Date.parse(`${todayInThailand()}T00:00:00Z`)) / DAY_MS);

  if (diffDays < 0) return { urgency: 'overdue', diffDays, label: `เลยกำหนด ${-diffDays} วัน` };
  if (diffDays === 0) return { urgency: 'today', diffDays, label: 'ส่งวันนี้' };
  if (diffDays === 1) return { urgency: 'soon', diffDays, label: 'ส่งพรุ่งนี้' };
  if (diffDays <= 3) return { urgency: 'soon', diffDays, label: `เหลือ ${diffDays} วัน` };
  return { urgency: 'upcoming', diffDays, label: `เหลือ ${diffDays} วัน` };
}
