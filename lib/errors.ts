export function getErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  // PostgrestError เป็น object ธรรมดาในบางกรณี
  if (typeof err === 'object' && err !== null && 'message' in err) return String(err.message);
  return 'Unexpected error';
}

/** รหัส error ของ Postgres / PostgREST เช่น 23505 = ข้อมูลซ้ำ */
export function getErrorCode(err: unknown): string | undefined {
  if (typeof err === 'object' && err !== null && 'code' in err && err.code) return String(err.code);
  return undefined;
}

/** ติดต่อฐานข้อมูลไม่ได้ชั่วคราว (ต่างจากบั๊กในโค้ด) */
export function isUnavailable(err: unknown): boolean {
  const code = getErrorCode(err);
  // 08 = connection, 53 = resource เต็ม, 57P = server กำลังปิดหรือเปิด, PGRST000-003 = PostgREST ต่อฐานข้อมูลไม่ได้
  if (code) return /^(08...|53...|57P..|PGRST00[0-3])$/.test(code);
  return getErrorMessage(err).includes('fetch failed');
}

/** ค่าที่ Postgres รับไม่ได้ เช่น ปี 0000 หรืออักขระ NUL (class 22) และผิด check constraint (23514) */
export function isBadData(err: unknown): boolean {
  return /^(22...|23514)$/.test(getErrorCode(err) ?? '');
}
