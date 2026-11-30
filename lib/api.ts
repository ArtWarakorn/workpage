/** เรียก API ฝั่ง client: คืน JSON หรือ throw Error พร้อมข้อความจาก server */
export async function api<T>(path: string, init?: { method: string; body?: unknown }): Promise<T> {
  const isForm = init?.body instanceof FormData;
  const res = await fetch(path, {
    method: init?.method ?? 'GET',
    ...(init?.body !== undefined && {
      headers: isForm ? undefined : { 'Content-Type': 'application/json' },
      body: isForm ? (init.body as FormData) : JSON.stringify(init.body),
    }),
  }).catch(() => {
    // ข้อความของ browser เป็นภาษาอังกฤษ เช่น Failed to fetch
    throw new Error('เชื่อมต่อระบบไม่สำเร็จ ตรวจสอบอินเทอร์เน็ตแล้วลองใหม่');
  });

  // session หมดอายุระหว่างใช้งาน: โหลดหน้าใหม่ทั้งหมดเพื่อล้างข้อมูลที่ค้างในหน้า
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  if (res.status === 401 && path !== '/api/login') window.location.assign('/login');

  const data: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const message =
      typeof data === 'object' && data !== null && 'error' in data ? String(data.error) : 'เชื่อมต่อระบบไม่สำเร็จ';
    throw new Error(message);
  }
  return data as T;
}
