const MONTHS = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];

/** เวลาจากฐานข้อมูล → "30 พ.ย. 2569 14:05:09" ตามเวลาไทย */
export function formatThaiDateTime(timestamp: string): string {
  const ms = Date.parse(timestamp);
  if (Number.isNaN(ms)) return timestamp;
  const local = new Date(ms + 7 * 60 * 60 * 1000).toISOString();
  return `${formatThaiDate(local.slice(0, 10))} ${local.slice(11, 19)}`;
}

/** "2026-11-30" → "30 พ.ย. 2569" (ไม่ใช้ Intl เพราะ server กับ browser อาจให้ผลไม่ตรงกัน) */
export function formatThaiDate(date: string): string {
  const [year, month, day] = date.split('-').map(Number);
  const name = MONTHS[(month ?? 0) - 1];
  return year && name && day ? `${day} ${name} ${year + 543}` : date;
}
