import 'server-only';
import { randomUUID } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import type { z } from 'zod';
import { audit, type AuditContext } from './audit';
import { getErrorCode, getErrorMessage, isBadData, isUnavailable } from './errors';
import { LIMITS, allow, type RateLimit } from './rateLimit';
import { getSession, type Session } from './session';

/** method ที่ไม่แก้ข้อมูล (Next เรียก GET ให้เองเมื่อได้ HEAD) */
const isRead = (request: NextRequest) => request.method === 'GET' || request.method === 'HEAD';

const MAX_JSON_CHARS = 32 * 1024;

/** error ที่ตั้งใจให้ผู้ใช้เห็นข้อความ นอกเหนือจากนี้จะตอบข้อความกลางเท่านั้น */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly retryAfter?: number,
  ) {
    super(message);
  }
}

export const tooManyRequests = (limit: RateLimit) =>
  new HttpError(429, 'ลองบ่อยเกินไป กรุณารอสักครู่แล้วลองใหม่', limit.windowSeconds);

interface OpenContext<P> extends AuditContext {
  request: NextRequest;
  params: P;
}

interface UserContext<P> extends OpenContext<P> {
  session: Session;
  userId: number;
}

type RouteArgs<P> = { params: Promise<P> };

// เชื่อ header เฉพาะบน Vercel ซึ่งเขียนทับค่าที่ client ส่งมา
function getClientIp(request: NextRequest): string {
  return (process.env.VERCEL && request.headers.get('x-real-ip')) || 'local';
}

function isSameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get('origin');
  if (!origin || !URL.canParse(origin)) return false;
  return new URL(origin).host === request.headers.get('host');
}

function secure(response: NextResponse, requestId: string): NextResponse {
  response.headers.set('Cache-Control', 'no-store');
  response.headers.set('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
  response.headers.set('X-Request-Id', requestId);
  return response;
}

async function run(
  request: NextRequest,
  handler: (context: AuditContext) => Promise<NextResponse>,
): Promise<NextResponse> {
  const context = { requestId: randomUUID(), ip: getClientIp(request) };
  try {
    if (!isRead(request) && !isSameOrigin(request)) {
      audit('cross_origin_blocked', context, null, { path: request.nextUrl.pathname });
      throw new HttpError(403, 'คำขอไม่ได้มาจากเว็บไซต์นี้');
    }
    return secure(await handler(context), context.requestId);
  } catch (caught) {
    const err = isBadData(caught) ? new HttpError(400, 'ข้อมูลไม่ถูกต้อง') : caught;
    if (err instanceof HttpError) {
      const response = NextResponse.json({ error: err.message }, { status: err.status });
      if (err.retryAfter) response.headers.set('Retry-After', String(err.retryAfter));
      return secure(response, context.requestId);
    }
    // รายละเอียดอยู่ใน log ฝั่ง server เท่านั้น
    console.error(
      JSON.stringify({
        requestId: context.requestId,
        path: request.nextUrl.pathname,
        code: getErrorCode(err),
        message: getErrorMessage(err),
      }),
    );
    audit('server_error', context, null, { path: request.nextUrl.pathname, code: getErrorCode(err) ?? null });
    if (isUnavailable(err)) {
      const response = NextResponse.json(
        { error: `ระบบไม่พร้อมใช้งานชั่วคราว กรุณาลองใหม่ (รหัส ${context.requestId.slice(0, 8)})` },
        { status: 503 },
      );
      response.headers.set('Retry-After', '10');
      return secure(response, context.requestId);
    }
    return secure(
      NextResponse.json({ error: `ระบบขัดข้อง กรุณาลองใหม่ (รหัส ${context.requestId.slice(0, 8)})` }, { status: 500 }),
      context.requestId,
    );
  }
}

/** endpoint ที่ไม่ต้อง login */
export function openRoute<P = Record<string, never>>(handler: (context: OpenContext<P>) => Promise<NextResponse>) {
  return (request: NextRequest, { params }: RouteArgs<P>) =>
    run(request, async (context) => handler({ ...context, request, params: await params }));
}

/** endpoint ที่ต้อง login: userId มาจาก session เสมอ ไม่รับจาก client */
export function userRoute<P = Record<string, never>>(handler: (context: UserContext<P>) => Promise<NextResponse>) {
  return (request: NextRequest, { params }: RouteArgs<P>) =>
    run(request, async (context) => {
      const session = await getSession();
      if (!session) throw new HttpError(401, 'กรุณาเข้าสู่ระบบใหม่');
      const userId = session.user.users_id;
      if (!isRead(request) && !(await allow(LIMITS.write, String(userId)))) throw tooManyRequests(LIMITS.write);
      return handler({ ...context, request, params: await params, session, userId });
    });
}

/** endpoint เฉพาะ admin: อ่าน role จากฐานข้อมูลทุก request การถอดสิทธิ์จึงมีผลทันที */
export function adminRoute<P = Record<string, never>>(handler: (context: UserContext<P>) => Promise<NextResponse>) {
  return userRoute<P>(async (context) => {
    if (context.session.user.role !== 'admin') {
      audit('admin_denied', { requestId: context.requestId, ip: context.ip }, context.userId, {
        path: context.request.nextUrl.pathname,
      });
      throw new HttpError(403, 'เฉพาะผู้ดูแลระบบเท่านั้น');
    }
    return handler(context);
  });
}

export function parse<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (!result.success) throw new HttpError(400, result.error.issues[0]?.message ?? 'ข้อมูลไม่ถูกต้อง');
  return result.data;
}

export async function readJson<T>(request: NextRequest, schema: z.ZodType<T>): Promise<T> {
  if (!request.headers.get('content-type')?.startsWith('application/json')) {
    throw new HttpError(415, 'รองรับเฉพาะ JSON');
  }
  if (Number(request.headers.get('content-length') ?? 0) > MAX_JSON_CHARS) throw new HttpError(413, 'ข้อมูลใหญ่เกินไป');
  const text = await request.text();
  if (text.length > MAX_JSON_CHARS) throw new HttpError(413, 'ข้อมูลใหญ่เกินไป');

  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new HttpError(400, 'รูปแบบข้อมูลไม่ถูกต้อง');
  }
  return parse(schema, value);
}
