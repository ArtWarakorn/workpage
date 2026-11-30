import Link from 'next/link';
import Button, { buttonClass } from '@/components/ui/Button';
import { TextField } from '@/components/ui/Field';
import { requirePageAdmin } from '@/lib/session';
import { supabase } from '@/lib/supabase';
import AdminShell from './_components/AdminShell';
import { adminMetadata } from './_components/metadata';
import UserList from './_components/UserList';

export const generateMetadata = adminMetadata;

const PAGE_SIZE = 50;

interface AdminUsersPageProps {
  searchParams: Promise<{ q?: string | string[]; page?: string | string[] }>;
}

export default async function AdminUsersPage({ searchParams }: AdminUsersPageProps) {
  const admin = await requirePageAdmin();
  const params = await searchParams;
  const q = typeof params.q === 'string' ? params.q.replace(/\p{Cc}/gu, '').trim().slice(0, 50) : '';
  const page = Math.min(Math.max(Number.parseInt(String(params.page ?? '1'), 10) || 1, 1), 10_000);
  const from = (page - 1) * PAGE_SIZE;

  let query = supabase.from('users').select('users_id, users_name, users_profile_url, role, is_active');
  if (/^\d{1,9}$/.test(q)) query = query.or(`users_id.eq.${Number(q)},users_name.ilike.*${q}*`);
  // ชื่อผู้ใช้เป็นตัวเลขล้วนได้ จึงค้นทั้งรหัสและชื่อ (q เป็นตัวเลขเท่านั้น ใส่ใน filter ได้ปลอดภัย)
  // หนีอักขระพิเศษของ LIKE ให้ค้นตามตัวอักษรจริง
  else if (q) query = query.ilike('users_name', `%${q.replace(/[\\%_*]/g, '\\$&')}%`);

  // ดึงเกินมาหนึ่งแถวเพื่อรู้ว่ามีหน้าถัดไปไหม
  const { data, error } = await query.order('users_id', { ascending: true }).range(from, from + PAGE_SIZE);
  if (error) throw error;

  const users = data.slice(0, PAGE_SIZE);
  const pageHref = (n: number) => `/admin?${new URLSearchParams({ ...(q && { q }), page: String(n) })}`;

  return (
    <AdminShell user={admin} current="/admin">
      <form className="mb-6 flex items-end gap-2" action="/admin">
        <TextField
          label="ค้นหาด้วยชื่อหรือรหัสนักศึกษา"
          className="max-w-sm flex-1"
          type="search"
          name="q"
          key={q}
          defaultValue={q}
          maxLength={50}
        />
        <Button type="submit" variant="secondary">
          ค้นหา
        </Button>
      </form>

      {users.length === 0 ? (
        <p className="py-6 text-mist">ไม่พบผู้ใช้ที่ตรงกับคำค้น</p>
      ) : (
        <UserList users={users} adminId={admin.users_id} />
      )}

      {(page > 1 || data.length > PAGE_SIZE) && (
        <nav className="mt-6 flex gap-2" aria-label="เปลี่ยนหน้า">
          {page > 1 && (
            <Link className={buttonClass('secondary')} href={pageHref(page - 1)}>
              หน้าก่อน
            </Link>
          )}
          {data.length > PAGE_SIZE && (
            <Link className={buttonClass('secondary')} href={pageHref(page + 1)}>
              หน้าถัดไป
            </Link>
          )}
        </nav>
      )}
    </AdminShell>
  );
}
