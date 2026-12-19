import { NextResponse } from 'next/server';
import { audit } from '@/lib/audit';
import { readJson, userRoute } from '@/lib/http';
import { pushOwnerKey } from '@/lib/push';
import { releasePushFromOthers } from '@/lib/session';
import { supabase } from '@/lib/supabase';
import { pushEndpointSchema } from '@/lib/validation';

export const POST = userRoute(async ({ request, userId, ...context }) => {
  const { endpoint } = await readJson(request, pushEndpointSchema);

  const previousOwner = await releasePushFromOthers(endpoint, userId);
  if (previousOwner !== null) audit('push_unsubscribed', context, previousOwner);

  const { data, error } = await supabase
    .from('push_subscriptions')
    .select('id')
    .eq('endpoint', endpoint)
    .eq('users_id', userId)
    .maybeSingle();
  if (error) throw error;

  return NextResponse.json({ active: data !== null, released: previousOwner !== null, owner: pushOwnerKey(userId) });
});
