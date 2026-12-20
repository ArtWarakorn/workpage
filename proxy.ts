import { NextResponse, type NextRequest } from 'next/server';

const isDev = process.env.NODE_ENV === 'development';

// ชื่อเดียวกับ lib/session.ts
const SESSION_COOKIE = process.env.NODE_ENV === 'production' ? '__Host-session' : 'session';

export function proxy(request: NextRequest) {
  // ตอบ 307 จริงก่อนเริ่ม stream หน้า loading (การตรวจสิทธิ์จริงยังอยู่ที่ requirePageUser)
  if (/^\/dashboard(\/|$)/.test(request.nextUrl.pathname) && !request.cookies.has(SESSION_COOKIE)) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  const nonce = Buffer.from(crypto.randomUUID()).toString('base64');
  const supabaseOrigin = process.env.SUPABASE_URL ? new URL(process.env.SUPABASE_URL).origin : '';

  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ''}`,
    // dev แทรก <style> เองโดยไม่มี nonce
    isDev ? "style-src-elem 'self' 'unsafe-inline'" : `style-src-elem 'self' 'nonce-${nonce}'`,
    // ตารางเรียนวางตำแหน่งด้วย style attribute
    "style-src-attr 'unsafe-inline'",
    `img-src 'self' blob: data: ${supabaseOrigin}`,
    "font-src 'self'",
    // service worker ของการแจ้งเตือน (script-src ที่มี strict-dynamic ไม่นับ 'self' จึงต้องระบุแยก)
    "worker-src 'self'",
    `connect-src 'self'${isDev ? ' ws:' : ''}`,
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(isDev ? [] : ['upgrade-insecure-requests']),
  ].join('; ');

  // Next อ่าน nonce จาก header ของ request แล้วใส่ใน <script> ให้เอง
  const headers = new Headers(request.headers);
  headers.set('Content-Security-Policy', csp);

  const response = NextResponse.next({ request: { headers } });
  response.headers.set('Content-Security-Policy', csp);
  return response;
}

export const config = {
  matcher: ['/((?!api/|_next/static|_next/image|favicon.ico|icon.png|icon-192.png|icon-512.png|icon-maskable-512.png|apple-icon.png|manifest.webmanifest).*)'],
};
