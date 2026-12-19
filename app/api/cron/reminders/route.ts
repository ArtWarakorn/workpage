import { createHash, timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { audit } from '@/lib/audit';
import { HttpError, openRoute } from '@/lib/http';
import { isPushConfigured, sendDailyReminders } from '@/lib/push';

export const maxDuration = 300;

const digest = (value: string) => createHash('sha256').update(value).digest();

/** Vercel Cron ส่ง Authorization: Bearer <CRON_SECRET> มาให้ ไม่ตั้งค่า = ไม่มีใครเรียกได้ (fail closed) */
function isCronRequest(header: string | null): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret || secret.length < 32 || !header) return false;
  // เทียบ hash ที่ยาวเท่ากันเสมอ ไม่ให้เวลาที่ใช้เทียบบอกใบ้ความลับ
  return timingSafeEqual(digest(header), digest(`Bearer ${secret}`));
}

// เรียกวันละครั้งตาม vercel.json (07:00 เวลาไทย)
export const GET = openRoute(async ({ request, ...context }) => {
  if (!isCronRequest(request.headers.get('authorization'))) {
    audit('cron_denied', context, null, { path: request.nextUrl.pathname });
    throw new HttpError(401, 'ไม่มีสิทธิ์');
  }
  if (!isPushConfigured()) return NextResponse.json({ skipped: 'push not configured' });

  const result = await sendDailyReminders(context.requestId);
  audit('push_reminders_sent', context, null, result);
  return NextResponse.json(result);
});
