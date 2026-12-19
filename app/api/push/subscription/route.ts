import { NextResponse } from 'next/server';
import { audit } from '@/lib/audit';
import { getErrorCode } from '@/lib/errors';
import { HttpError, readJson, userRoute } from '@/lib/http';
import { isAllowedEndpoint, isPushConfigured, pushOwnerKey } from '@/lib/push';
import { supabase } from '@/lib/supabase';
import { pushEndpointSchema, pushSubscriptionSchema } from '@/lib/validation';

// เปิดรับแจ้งเตือนบนเครื่องนี้ (body = PushSubscription.toJSON())
export const POST = userRoute(async ({ request, userId, ...context }) => {
  if (!isPushConfigured()) throw new HttpError(503, 'ระบบแจ้งเตือนยังไม่เปิดใช้งาน');
  const body = await readJson(request, pushSubscriptionSchema);
  if (!isAllowedEndpoint(body.endpoint)) throw new HttpError(400, 'browser นี้ไม่รองรับการแจ้งเตือน');

  // browser เดียวกันเคยเปิดให้บัญชีอื่น (เครื่องใช้ร่วมกัน): ย้ายมาเป็นของคนที่ login อยู่ตอนนี้
  const { error } = await supabase
    .from('push_subscriptions')
    .upsert(
      { users_id: userId, endpoint: body.endpoint, p256dh: body.keys.p256dh, auth: body.keys.auth },
      { onConflict: 'endpoint' },
    );
  if (getErrorCode(error) === 'WP003') throw new HttpError(409, 'เปิดแจ้งเตือนได้สูงสุด 10 เครื่องต่อบัญชี');
  if (error) throw error;

  audit('push_subscribed', context, userId);
  return NextResponse.json({ success: true, owner: pushOwnerKey(userId) }, { status: 201 });
});

// ปิดแจ้งเตือนบนเครื่องนี้ ลบได้เฉพาะของตัวเอง
export const DELETE = userRoute(async ({ request, userId, ...context }) => {
  const { endpoint } = await readJson(request, pushEndpointSchema);
  const { data, error } = await supabase
    .from('push_subscriptions')
    .delete()
    .eq('endpoint', endpoint)
    .eq('users_id', userId)
    .select('id');
  if (error) throw error;

  if (data.length > 0) audit('push_unsubscribed', context, userId);
  return NextResponse.json({ success: true });
});
