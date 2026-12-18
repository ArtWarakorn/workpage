import { NextResponse } from 'next/server';
import { HttpError, tooManyRequests, userRoute } from '@/lib/http';
import { isPushConfigured, sendToTargets } from '@/lib/push';
import { LIMITS, allow } from '@/lib/rateLimit';
import { supabase } from '@/lib/supabase';

// ส่งแจ้งเตือนทดสอบไปทุกเครื่องของตัวเอง
export const POST = userRoute(async ({ userId, requestId }) => {
  if (!isPushConfigured()) throw new HttpError(503, 'ระบบแจ้งเตือนยังไม่เปิดใช้งาน');
  if (!(await allow(LIMITS.pushTest, String(userId)))) throw tooManyRequests(LIMITS.pushTest);

  const { data, error } = await supabase
    .from('push_subscriptions')
    .select('id, endpoint, p256dh, auth')
    .eq('users_id', userId);
  if (error) throw error;
  if (data.length === 0) throw new HttpError(409, 'ยังไม่ได้เปิดการแจ้งเตือนบนเครื่องไหนเลย');

  const result = await sendToTargets(
    data,
    { title: 'ทดสอบการแจ้งเตือน', body: 'การแจ้งเตือนทำงานแล้ว ระบบจะเตือนงานใกล้ส่งทุกเช้า', tag: 'test' },
    requestId,
  );
  if (result.sent === 0) throw new HttpError(502, 'ส่งการแจ้งเตือนไม่สำเร็จ ลองปิดแล้วเปิดการแจ้งเตือนใหม่');
  return NextResponse.json(result);
});
