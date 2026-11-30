import { NextResponse } from 'next/server';
import { audit } from '@/lib/audit';
import { openRoute } from '@/lib/http';
import { clearSessionCookie, getSession, revokeSession } from '@/lib/session';

export const POST = openRoute(async (context) => {
  const session = await getSession();
  if (session) {
    await revokeSession(session.tokenHash);
    audit('logout', context, session.user.users_id);
  }
  await clearSessionCookie();
  return NextResponse.json({ success: true });
});
