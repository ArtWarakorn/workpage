import 'server-only';
import { after } from 'next/server';
import type { Database } from '@/types/database';
import { pseudonymize } from './crypto';
import { getErrorMessage } from './errors';
import { LIMITS, allow } from './rateLimit';
import { supabase } from './supabase';

export type AuditEvent =
  | 'login_success'
  | 'login_failed'
  | 'login_rate_limited'
  | 'logout'
  | 'register'
  | 'password_changed'
  | 'password_change_failed'
  | 'username_changed'
  | 'profile_image_changed'
  | 'profile_image_removed'
  | 'push_subscribed'
  | 'push_unsubscribed'
  | 'push_reminders_sent'
  | 'cron_denied'
  | 'timetable_cleared'
  | 'done_works_deleted'
  | 'cross_origin_blocked'
  | 'login_suspended'
  | 'admin_denied'
  | 'admin_role_changed'
  | 'admin_user_suspended'
  | 'admin_user_restored'
  | 'admin_sessions_revoked'
  | 'admin_subject_created'
  | 'admin_subject_updated'
  | 'admin_subject_deleted'
  | 'server_error';

const ALERT_EVENTS: ReadonlySet<AuditEvent> = new Set([
  'login_rate_limited',
  'cross_origin_blocked',
  'server_error',
  'admin_denied',
  'admin_role_changed',
  'cron_denied',
]);

/** เหตุการณ์ที่คนนอกทำให้เกิดได้ไม่จำกัด (login_failed ถูกจำกัดด้วยโควตา login อยู่แล้ว) */
const THROTTLED_EVENTS: ReadonlySet<AuditEvent> = new Set([
  'login_rate_limited',
  'cross_origin_blocked',
  'server_error',
  'admin_denied',
  'cron_denied',
]);

async function isNoise(event: AuditEvent, ipHash: string): Promise<boolean> {
  if (!THROTTLED_EVENTS.has(event)) return false;
  try {
    return !(await allow(LIMITS.auditNoise, `${event}:${ipHash}`));
  } catch {
    return false; // ตรวจไม่ได้ = บันทึกไว้ก่อน
  }
}

export interface AuditContext {
  requestId: string;
  ip: string;
}

type Detail = Database['workpage']['Tables']['audit_log']['Row']['detail'];

/** บันทึกหลังตอบ response แล้ว จึงไม่ทำให้ผู้ใช้รอ ห้ามใส่รหัสผ่านหรือ token ใน detail */
export function audit(event: AuditEvent, context: AuditContext, userId: number | null = null, detail: Detail = null) {
  after(async () => {
    const entry = { event, users_id: userId, ip_hash: pseudonymize(context.ip), request_id: context.requestId, detail };
    // JSON.stringify ทำให้ขึ้นบรรทัดใหม่ปลอมใน log ไม่ได้
    console.log(JSON.stringify({ audit: true, ...entry }));

    if (await isNoise(event, entry.ip_hash)) return;

    const { error } = await supabase.from('audit_log').insert(entry);
    if (error) console.error(JSON.stringify({ auditWriteFailed: true, event, message: error.message }));

    const webhook = process.env.ALERT_WEBHOOK_URL;
    if (!webhook || !ALERT_EVENTS.has(event)) return;
    try {
      const text = `[workpage] ${event} request=${context.requestId}`;
      await fetch(webhook, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, content: text }), // text = Slack, content = Discord
        signal: AbortSignal.timeout(5000),
        redirect: 'error',
      });
    } catch (err) {
      console.error(JSON.stringify({ alertFailed: true, event, message: getErrorMessage(err) }));
    }
  });
}
