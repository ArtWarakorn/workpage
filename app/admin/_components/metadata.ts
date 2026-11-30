import type { Metadata } from 'next';
import { getSession } from '@/lib/session';

/** หน้า 404 ของคนที่ไม่ใช่ admin ใช้ metadata ของหน้าด้วย จึงใส่ชื่อหน้าให้ admin เท่านั้น */
export async function adminMetadata(): Promise<Metadata> {
  const session = await getSession();
  if (session?.user.role !== 'admin') return {};
  return { title: 'จัดการระบบ | Work Page', robots: { index: false, follow: false } };
}
