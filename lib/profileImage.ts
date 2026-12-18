import 'server-only';
import { randomUUID } from 'node:crypto';
import type { NextRequest } from 'next/server';
import { HttpError } from './http';
import { MAX_IMAGE_BYTES, detectImage } from './image';
import { supabase } from './supabase';

const BUCKET = 'profiles';
const MAX_BODY_BYTES = MAX_IMAGE_BYTES + 64 * 1024;
// ชื่อไฟล์ที่ระบบตั้งเอง ใช้ตรวจก่อนลบไฟล์เก่า
const OWN_FILE = /^[0-9a-f-]{36}\.(jpg|png|gif|webp)$/;

const bucket = () => supabase.storage.from(BUCKET);

/** อ่านรูปจาก multipart field "file" แล้วตรวจชนิดจากเนื้อไฟล์ */
export async function readImageUpload(request: NextRequest) {
  if (!request.headers.get('content-type')?.startsWith('multipart/form-data')) {
    throw new HttpError(415, 'รองรับเฉพาะ multipart/form-data');
  }
  const length = Number(request.headers.get('content-length'));
  if (!length) throw new HttpError(411, 'ไม่ทราบขนาดข้อมูล');
  if (length > MAX_BODY_BYTES) throw new HttpError(413, 'รูปต้องมีขนาดไม่เกิน 4 MB');

  const form = await request.formData().catch(() => {
    throw new HttpError(400, 'รูปแบบข้อมูลไม่ถูกต้อง');
  });
  const file = form.get('file');
  if (!(file instanceof File) || file.size === 0) throw new HttpError(400, 'กรุณาเลือกรูป');
  if (file.size > MAX_IMAGE_BYTES) throw new HttpError(413, 'รูปต้องมีขนาดไม่เกิน 4 MB');

  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = detectImage(bytes);
  if (!type) throw new HttpError(400, 'รองรับเฉพาะรูป JPG, PNG, WebP และ GIF');
  return { bytes, ...type };
}

/** อัปโหลดด้วยชื่อสุ่มใหม่ทุกครั้ง (ไม่ทับไฟล์เดิม browser จึงไม่แสดงรูปเก่าจาก cache) */
export async function uploadProfileImage(image: { bytes: Uint8Array; mime: string; extension: string }) {
  const fileName = `${randomUUID()}.${image.extension}`;
  const { error } = await bucket().upload(fileName, image.bytes, { contentType: image.mime, upsert: false });
  if (error) throw error;
  return { fileName, url: bucket().getPublicUrl(fileName).data.publicUrl };
}

/** ลบไฟล์จาก URL ที่เก็บในตาราง users เฉพาะไฟล์ใน bucket นี้ที่ระบบตั้งชื่อเอง ลบไม่ได้แค่ log ไว้ */
export async function removeProfileImage(url: string | null, requestId: string): Promise<void> {
  if (!url) return;
  const prefix = bucket().getPublicUrl('').data.publicUrl;
  if (!url.startsWith(prefix)) return;
  const fileName = url.slice(prefix.length).replace(/^\//, '');
  if (!OWN_FILE.test(fileName)) return;

  const { error } = await bucket().remove([fileName]);
  if (error) console.error(JSON.stringify({ requestId, profileImageRemoveFailed: error.message }));
}
