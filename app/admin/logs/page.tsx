import Link from 'next/link';
import Button, { buttonClass } from '@/components/ui/Button';
import { SelectField } from '@/components/ui/Field';
import type { AuditEvent } from '@/lib/audit';
import { formatThaiDateTime } from '@/lib/date';
import { requirePageAdmin } from '@/lib/session';
import { supabase } from '@/lib/supabase';
import AdminShell from '../_components/AdminShell';
import { adminMetadata } from '../_components/metadata';

export const generateMetadata = adminMetadata;

const PAGE_SIZE = 50;

const EVENT_TH: Record<AuditEvent, string> = {
  login_success: 'เข้าสู่ระบบ',
  login_failed: 'เข้าสู่ระบบไม่สำเร็จ',
  login_rate_limited: 'ลองเข้าสู่ระบบบ่อยเกินไป',
  login_suspended: 'บัญชีที่ถูกระงับพยายามเข้า',
  logout: 'ออกจากระบบ',
  register: 'สมัครสมาชิก',
  password_changed: 'เปลี่ยนรหัสผ่าน',
  password_change_failed: 'ยืนยันรหัสผ่านไม่ถูกต้อง',
  username_changed: 'เปลี่ยนชื่อผู้ใช้',
  profile_image_changed: 'เปลี่ยนรูปโปรไฟล์',
  profile_image_removed: 'ลบรูปโปรไฟล์',
  push_subscribed: 'เปิดการแจ้งเตือน',
  push_unsubscribed: 'ปิดการแจ้งเตือน',
  push_reminders_sent: 'ส่งแจ้งเตือนประจำวัน',
  cron_denied: 'เรียกงานตั้งเวลาโดยไม่มีสิทธิ์',
  timetable_cleared: 'ลบตารางทั้งหมด',
  done_works_deleted: 'ลบงานที่ส่งแล้ว',
  cross_origin_blocked: 'บล็อกคำขอจากเว็บอื่น',
  server_error: 'ระบบขัดข้อง',
  admin_denied: 'คนที่ไม่ใช่ผู้ดูแลเรียกใช้ระบบจัดการ',
  admin_role_changed: 'เปลี่ยนสิทธิ์ผู้ใช้',
  admin_user_suspended: 'ระงับบัญชี',
  admin_user_restored: 'เลิกระงับบัญชี',
  admin_sessions_revoked: 'บังคับออกจากระบบ',
  admin_subject_created: 'เพิ่มรายวิชา',
  admin_subject_updated: 'แก้ไขรายวิชา',
  admin_subject_deleted: 'ลบรายวิชา',
};

const WARNINGS: ReadonlySet<string> = new Set<AuditEvent>([
  'login_failed',
  'login_rate_limited',
  'login_suspended',
  'password_change_failed',
  'cross_origin_blocked',
  'server_error',
  'admin_denied',
  'cron_denied',
]);

const isEvent = (value: unknown): value is AuditEvent => typeof value === 'string' && Object.hasOwn(EVENT_TH, value);

interface AdminLogsPageProps {
  searchParams: Promise<{ event?: string | string[]; before?: string | string[] }>;
}

export default async function AdminLogsPage({ searchParams }: AdminLogsPageProps) {
  const admin = await requirePageAdmin();
  const params = await searchParams;
  const event = isEvent(params.event) ? params.event : '';
  const before = Number(params.before);

  let query = supabase.from('audit_log').select('id, created_at, event, users_id, request_id, detail');
  if (event) query = query.eq('event', event);
  if (Number.isSafeInteger(before) && before > 0) query = query.lt('id', before);

  const { data, error } = await query.order('id', { ascending: false }).limit(PAGE_SIZE + 1);
  if (error) throw error;

  const entries = data.slice(0, PAGE_SIZE);
  const ids = [...new Set(entries.flatMap((e) => (e.users_id === null ? [] : [e.users_id])))];
  const { data: users, error: usersError } = await supabase.from('users').select('users_id, users_name').in('users_id', ids);
  if (usersError) throw usersError;
  const names = new Map(users.map((u) => [u.users_id, u.users_name]));

  const last = entries.at(-1);
  const olderHref =
    data.length > PAGE_SIZE && last
      ? `/admin/logs?${new URLSearchParams({ ...(event && { event }), before: String(last.id) })}`
      : null;

  return (
    <AdminShell user={admin} current="/admin/logs">
      <form className="mb-6 flex items-end gap-2" action="/admin/logs">
        <SelectField label="เหตุการณ์" className="max-w-sm flex-1" name="event" key={event} defaultValue={event}>
          <option value="">ทั้งหมด</option>
          {Object.entries(EVENT_TH).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </SelectField>
        <Button type="submit" variant="secondary">
          กรอง
        </Button>
      </form>

      {entries.length === 0 ? (
        <p className="py-6 text-mist">ไม่มีเหตุการณ์</p>
      ) : (
        <ol className="divide-y divide-line border-y border-line">
          {entries.map((entry) => (
            <li key={entry.id} className="grid gap-x-6 gap-y-0.5 py-3 desk:grid-cols-[13rem_1fr_14rem]">
              <time dateTime={entry.created_at} className="text-sm text-mist tabular-nums desk:leading-6">
                {formatThaiDateTime(entry.created_at)}
              </time>
              <div className="min-w-0">
                <p className={`font-semibold ${WARNINGS.has(entry.event) ? 'text-unsent' : ''}`}>
                  {isEvent(entry.event) ? EVENT_TH[entry.event] : entry.event}
                </p>
                {entry.detail && (
                  <p className="text-sm break-all text-mist">
                    {Object.entries(entry.detail)
                      .map(([key, value]) => `${key}: ${value}`)
                      .join(', ')}
                  </p>
                )}
              </div>
              <p className="min-w-0 text-sm break-words text-mist desk:text-right desk:leading-6">
                {entry.users_id === null ? 'ไม่ทราบผู้ใช้' : `${names.get(entry.users_id) ?? ''} (${entry.users_id})`}
              </p>
            </li>
          ))}
        </ol>
      )}

      {olderHref && (
        <Link className={buttonClass('secondary', 'mt-6')} href={olderHref}>
          ดูเหตุการณ์เก่ากว่านี้
        </Link>
      )}
    </AdminShell>
  );
}
