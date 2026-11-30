import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { audit } from '@/lib/audit';
import { pseudonymize } from '@/lib/crypto';
import { getErrorCode } from '@/lib/errors';
import { HttpError, openRoute, parse, tooManyRequests } from '@/lib/http';
import { MAX_IMAGE_BYTES, detectImage } from '@/lib/image';
import { hashPassword } from '@/lib/password';
import { LIMITS, allow } from '@/lib/rateLimit';
import { supabase } from '@/lib/supabase';
import { registerSchema } from '@/lib/validation';

const MAX_BODY_BYTES = MAX_IMAGE_BYTES + 64 * 1024;

// สมัครสมาชิก (multipart: ข้อมูลบัญชี + รูปโปรไฟล์ที่ไม่บังคับ)
export const POST = openRoute(async ({ request, ...context }) => {
  if (!(await allow(LIMITS.register, pseudonymize(context.ip)))) throw tooManyRequests(LIMITS.register);

  if (!request.headers.get('content-type')?.startsWith('multipart/form-data')) {
    throw new HttpError(415, 'รองรับเฉพาะ multipart/form-data');
  }
  const length = Number(request.headers.get('content-length'));
  if (!length) throw new HttpError(411, 'ไม่ทราบขนาดข้อมูล');
  if (length > MAX_BODY_BYTES) throw new HttpError(413, 'รูปต้องมีขนาดไม่เกิน 4 MB');

  const form = await request.formData().catch(() => {
    throw new HttpError(400, 'รูปแบบข้อมูลไม่ถูกต้อง');
  });
  const body = parse(registerSchema, {
    users_id: form.get('users_id'),
    users_name: form.get('users_name'),
    password: form.get('password'),
  });

  const file = form.get('file');
  let image: { bytes: Uint8Array; mime: string; extension: string } | null = null;
  if (file instanceof File && file.size > 0) {
    if (file.size > MAX_IMAGE_BYTES) throw new HttpError(413, 'รูปต้องมีขนาดไม่เกิน 4 MB');
    const bytes = new Uint8Array(await file.arrayBuffer());
    const type = detectImage(bytes);
    if (!type) throw new HttpError(400, 'รองรับเฉพาะรูป JPG, PNG, WebP และ GIF');
    image = { bytes, ...type };
  }

  const userId = Number(body.users_id);
  const { data: sameName, error: lookupError } = await supabase
    .from('users')
    .select('users_id')
    .eq('users_name', body.users_name)
    .limit(1);
  if (lookupError) throw lookupError;

  const duplicate = new HttpError(409, 'รหัสนักศึกษาหรือชื่อผู้ใช้นี้ถูกใช้แล้ว');
  if (sameName.length > 0) throw duplicate;

  const { error } = await supabase.from('users').insert({
    users_id: userId,
    users_name: body.users_name,
    password: await hashPassword(body.password),
  });
  if (error) throw getErrorCode(error) === '23505' ? duplicate : error;
  audit('register', context, userId);

  // อัปโหลดหลังสร้างบัญชีสำเร็จเท่านั้น คนที่ไม่มีบัญชีจึงฝากไฟล์ไม่ได้
  if (image) {
    const bucket = supabase.storage.from('profiles');
    const fileName = `${randomUUID()}.${image.extension}`;
    const upload = await bucket.upload(fileName, image.bytes, { contentType: image.mime, upsert: false });
    if (upload.error) {
      console.error(JSON.stringify({ requestId: context.requestId, uploadFailed: upload.error.message }));
      return NextResponse.json({ success: true, imageSaved: false }, { status: 201 });
    }
    const { error: updateError } = await supabase
      .from('users')
      .update({ users_profile_url: bucket.getPublicUrl(fileName).data.publicUrl })
      .eq('users_id', userId);
    // บัญชีสร้างแล้ว ถ้าตอบ error ผู้ใช้จะสมัครซ้ำแล้วเจอว่าชื่อถูกใช้
    if (updateError) {
      console.error(JSON.stringify({ requestId: context.requestId, profileUpdateFailed: updateError.message }));
      await bucket.remove([fileName]);
      return NextResponse.json({ success: true, imageSaved: false }, { status: 201 });
    }
  }

  return NextResponse.json({ success: true }, { status: 201 });
});
