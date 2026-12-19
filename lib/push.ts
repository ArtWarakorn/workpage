import 'server-only';
import { WebPushError, sendNotification } from 'web-push';
import { pseudonymize } from './crypto';
import { todayInThailand } from './deadline';
import { supabase } from './supabase';

/**
 * server จะส่ง request ไปที่ endpoint ที่ browser ให้มา จึงรับเฉพาะ push service จริง (กัน SSRF)
 * Chrome/Edge/Opera/Samsung = FCM, Firefox = Mozilla, Safari = Apple, Edge บน Windows บางรุ่น = WNS
 */
const EXACT_HOSTS = new Set(['fcm.googleapis.com', 'updates.push.services.mozilla.com']);
const HOST_SUFFIXES = ['.push.apple.com', '.notify.windows.com'];

export function isAllowedEndpoint(endpoint: string): boolean {
  if (!URL.canParse(endpoint)) return false;
  const url = new URL(endpoint);
  if (url.protocol !== 'https:' || url.port !== '' || url.username || url.password) return false;
  const host = url.hostname.toLowerCase();
  return EXACT_HOSTS.has(host) || HOST_SUFFIXES.some((suffix) => host.endsWith(suffix));
}

/** กุญแจสาธารณะ VAPID ส่งให้ browser ได้ ถ้าไม่ตั้งค่าไว้ = ปิดระบบแจ้งเตือน */
export function getVapidPublicKey(): string | null {
  return process.env.VAPID_PUBLIC_KEY || null;
}

function getVapidDetails() {
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;
  if (!publicKey || !privateKey || !subject) return null;
  return { publicKey, privateKey, subject };
}

export const isPushConfigured = () => getVapidDetails() !== null;

export const pushOwnerKey = (userId: number) => pseudonymize(`push-owner:${userId}`);

export interface PushMessage {
  title: string;
  body: string;
  /** แจ้งเตือนที่ tag เดียวกันจะแทนที่อันเดิม ไม่ซ้อนกัน */
  tag: string;
}

type Target = { id: number; endpoint: string; p256dh: string; auth: string };

/** ส่งไปเครื่องเดียว คืน 'gone' ถ้า push service บอกว่าเครื่องนี้ยกเลิกแล้ว */
async function sendOne(target: Target, message: PushMessage, requestId: string): Promise<'sent' | 'gone' | 'failed'> {
  const vapidDetails = getVapidDetails();
  // ตรวจซ้ำตอนส่ง เผื่อข้อมูลในตารางถูกแก้จากทางอื่น
  if (!vapidDetails || !isAllowedEndpoint(target.endpoint)) return 'failed';
  try {
    await sendNotification(
      { endpoint: target.endpoint, keys: { p256dh: target.p256dh, auth: target.auth } },
      // เข้ารหัสระหว่าง server กับ browser (RFC 8291) push service อ่านเนื้อหาไม่ได้
      JSON.stringify(message),
      { vapidDetails, TTL: 12 * 60 * 60, urgency: 'normal', timeout: 10_000 },
    );
    return 'sent';
  } catch (err) {
    const status = err instanceof WebPushError ? err.statusCode : undefined;
    if (status === 404 || status === 410) return 'gone';
    // endpoint เป็น URL ลับของเครื่อง ไม่บันทึกลง log
    console.error(JSON.stringify({ requestId, pushFailed: true, subscription: target.id, status: status ?? null }));
    return 'failed';
  }
}

/** ส่งหลายเครื่องพร้อมกันทีละชุด และลบเครื่องที่ยกเลิกแล้วออกจากตาราง */
export async function sendToTargets(targets: Target[], message: PushMessage, requestId: string) {
  let sent = 0;
  const gone: number[] = [];
  for (let i = 0; i < targets.length; i += 10) {
    const batch = targets.slice(i, i + 10);
    const results = await Promise.all(batch.map((t) => sendOne(t, message, requestId)));
    results.forEach((result, j) => {
      if (result === 'sent') sent += 1;
      if (result === 'gone') gone.push(batch[j]!.id);
    });
  }
  if (gone.length > 0) {
    const { error } = await supabase.from('push_subscriptions').delete().in('id', gone);
    if (error) console.error(JSON.stringify({ requestId, pushCleanupFailed: error.message }));
  }
  return { sent, removed: gone.length };
}

const PAGE_SIZE = 1000;
const ACCOUNTS_AT_ONCE = 20;

async function fetchAll<T>(
  fetchPage: (afterId: number) => PromiseLike<{ data: T[] | null; error: unknown }>,
  getId: (row: T) => number,
): Promise<T[]> {
  const rows: T[] = [];
  let afterId = 0;
  for (;;) {
    const { data, error } = await fetchPage(afterId);
    if (error) throw error;
    const last = data?.at(-1);
    if (!data || !last) return rows;
    rows.push(...data);
    afterId = getId(last);
  }
}

async function forEachAtOnce<T>(items: T[], limit: number, run: (item: T) => Promise<void>): Promise<void> {
  const queue = items.values();
  const errors: unknown[] = [];
  const work = async () => {
    for (const item of queue) {
      try {
        await run(item);
      } catch (err) {
        errors.push(err);
      }
    }
  };
  await Promise.all(Array.from({ length: limit }, work));
  if (errors.length > 0) throw errors[0];
}

const addDays = (date: string, days: number) =>
  new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);

/** ข้อความสรุปจำนวนงาน ไม่ใส่ชื่องาน เพราะแจ้งเตือนขึ้นบนหน้าจอล็อกที่คนอื่นเห็นได้ */
function reminderBody(counts: { overdue: number; today: number; tomorrow: number }): string {
  return [
    counts.today && `ส่งวันนี้ ${counts.today} งาน`,
    counts.tomorrow && `ส่งพรุ่งนี้ ${counts.tomorrow} งาน`,
    counts.overdue && `เลยกำหนด ${counts.overdue} งาน`,
  ]
    .filter(Boolean)
    .join(' · ');
}

/** งานตั้งเวลาวันละครั้ง: แจ้งงานที่ส่งวันนี้ พรุ่งนี้ และเลยกำหนดไม่เกิน 7 วัน ให้บัญชีที่ยังใช้งานได้ */
export async function sendDailyReminders(requestId: string) {
  const today = todayInThailand();
  const tomorrow = addDays(today, 1);

  const subscriptions = await fetchAll(
    (afterId) =>
      supabase
        .from('push_subscriptions')
        .select('id, users_id, endpoint, p256dh, auth, users!inner(is_active)')
        .eq('users.is_active', true)
        .gt('id', afterId)
        .order('id')
        .limit(PAGE_SIZE),
    (s) => s.id,
  );

  const targetsOf = new Map<number, Target[]>();
  for (const s of subscriptions) targetsOf.set(s.users_id, [...(targetsOf.get(s.users_id) ?? []), s]);
  const userIds = [...targetsOf.keys()];
  const counts = new Map<number, { overdue: number; today: number; tomorrow: number }>();

  for (let i = 0; i < userIds.length; i += 200) {
    const works = await fetchAll(
      (afterId) =>
        supabase
          .from('work')
          .select('work_id, users_id, work_date_end')
          .in('users_id', userIds.slice(i, i + 200))
          .or('work_status.is.null,work_status.eq.false')
          .gte('work_date_end', addDays(today, -7))
          .lte('work_date_end', tomorrow)
          .gt('work_id', afterId)
          .order('work_id')
          .limit(PAGE_SIZE),
      (w) => w.work_id,
    );

    for (const work of works) {
      if (work.users_id === null || !work.work_date_end) continue;
      const c = counts.get(work.users_id) ?? { overdue: 0, today: 0, tomorrow: 0 };
      if (work.work_date_end < today) c.overdue += 1;
      else if (work.work_date_end === today) c.today += 1;
      else c.tomorrow += 1;
      counts.set(work.users_id, c);
    }
  }

  let users = 0;
  let sent = 0;
  let removed = 0;
  await forEachAtOnce([...counts], ACCOUNTS_AT_ONCE, async ([users_id, c]) => {
    // จองสิทธิ์ส่งของวันนี้ก่อน: cron ที่รันซ้ำจะได้แถวว่างกลับมา จึงไม่ส่งซ้ำ
    const { data: claimed, error: claimError } = await supabase
      .from('push_reminder_log')
      .upsert({ users_id, sent_on: today }, { onConflict: 'users_id,sent_on', ignoreDuplicates: true })
      .select('users_id');
    if (claimError) throw claimError;
    if (claimed.length === 0) return;

    users += 1;
    const result = await sendToTargets(
      targetsOf.get(users_id) ?? [],
      { title: 'งานใกล้ถึงกำหนดส่ง', body: reminderBody(c), tag: 'daily-reminder' },
      requestId,
    );
    sent += result.sent;
    removed += result.removed;

    if (result.sent === 0) {
      const { error: releaseError } = await supabase
        .from('push_reminder_log')
        .delete()
        .eq('users_id', users_id)
        .eq('sent_on', today);
      if (releaseError) console.error(JSON.stringify({ requestId, reminderReleaseFailed: releaseError.message }));
    }
  });

  // เก็บประวัติไว้แค่ 30 วัน
  const { error: cleanupError } = await supabase.from('push_reminder_log').delete().lt('sent_on', addDays(today, -30));
  if (cleanupError) console.error(JSON.stringify({ requestId, reminderLogCleanupFailed: cleanupError.message }));

  return { users, sent, removed };
}
