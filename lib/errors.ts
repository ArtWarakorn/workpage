export function getErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  // PostgrestError เป็น object ธรรมดาในบางกรณี
  if (typeof err === 'object' && err !== null && 'message' in err) return String(err.message);
  return 'Unexpected error';
}

/** รหัส error ของ Postgres / PostgREST เช่น 23505 = ข้อมูลซ้ำ */
export function getErrorCode(err: unknown): string | undefined {
  if (typeof err === 'object' && err !== null && 'code' in err) return String(err.code);
  return undefined;
}
