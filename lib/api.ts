/** เรียก API ฝั่ง client: คืน JSON หรือ throw Error พร้อมข้อความจาก server */
export async function api<T>(path: string, init?: { method: string; body?: unknown }): Promise<T> {
  const res = await fetch(path, {
    method: init?.method ?? 'GET',
    ...(init?.body !== undefined && {
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(init.body),
    }),
  });
  const data: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const message =
      typeof data === 'object' && data !== null && 'error' in data ? String(data.error) : 'เชื่อมต่อระบบไม่สำเร็จ';
    throw new Error(message);
  }
  return data as T;
}
