import { randomUUID } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { getErrorMessage } from '@/lib/errors';
import { supabase } from '@/lib/supabase';

// ใช้ตอนสมัครสมาชิก (ยังไม่มี session) จึงจำกัดชนิดและขนาดไฟล์แทน
const EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};
const MAX_BYTES = 4 * 1024 * 1024; // Vercel รับ request body ได้ไม่เกิน 4.5MB

export async function POST(request: NextRequest) {
  try {
    const file = (await request.formData()).get('file');

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'ไม่พบไฟล์รูป' }, { status: 400 });
    }
    const extension = EXTENSIONS[file.type];
    if (!extension) {
      return NextResponse.json({ error: 'รองรับเฉพาะรูป JPG, PNG, WebP และ GIF' }, { status: 400 });
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json({ error: 'รูปต้องมีขนาดไม่เกิน 4 MB' }, { status: 400 });
    }

    // ไม่ใช้ชื่อไฟล์เดิม: Supabase Storage ไม่รับชื่อภาษาไทย
    const fileName = `${randomUUID()}.${extension}`;
    const bucket = supabase.storage.from('profiles');

    const { error } = await bucket.upload(fileName, Buffer.from(await file.arrayBuffer()), {
      contentType: file.type,
      upsert: false,
    });
    if (error) throw error;

    return NextResponse.json({ url: bucket.getPublicUrl(fileName).data.publicUrl });
  } catch (err) {
    console.error('Upload error:', err);
    return NextResponse.json({ error: getErrorMessage(err) }, { status: 500 });
  }
}
