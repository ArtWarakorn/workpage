import { NextResponse } from 'next/server';
import { audit } from '@/lib/audit';
import { userRoute } from '@/lib/http';
import { readImageUpload, removeProfileImage, uploadProfileImage } from '@/lib/profileImage';
import { supabase } from '@/lib/supabase';

// เปลี่ยนรูปโปรไฟล์ (multipart: file)
export const POST = userRoute(async ({ request, session, userId, ...context }) => {
  const image = await readImageUpload(request);
  const oldUrl = session.user.users_profile_url;

  const { fileName, url } = await uploadProfileImage(image);
  const { error } = await supabase.from('users').update({ users_profile_url: url }).eq('users_id', userId);
  if (error) {
    await supabase.storage.from('profiles').remove([fileName]);
    throw error;
  }

  await removeProfileImage(oldUrl, context.requestId);
  audit('profile_image_changed', context, userId);
  return NextResponse.json({ users_profile_url: url });
});

// ลบรูปโปรไฟล์ กลับไปใช้ตัวอักษรแรกของชื่อ
export const DELETE = userRoute(async ({ session, userId, ...context }) => {
  const oldUrl = session.user.users_profile_url;
  if (!oldUrl) return NextResponse.json({ users_profile_url: null });

  const { error } = await supabase.from('users').update({ users_profile_url: null }).eq('users_id', userId);
  if (error) throw error;

  await removeProfileImage(oldUrl, context.requestId);
  audit('profile_image_removed', context, userId);
  return NextResponse.json({ users_profile_url: null });
});
