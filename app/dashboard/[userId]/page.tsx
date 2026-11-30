import { notFound, redirect } from 'next/navigation';
import { decryptId } from '@/lib/encryptId';
import { getSessionUserId } from '@/lib/session';
import { supabase } from '@/lib/supabase';
import DashboardClient from './_components/DashboardClient';

interface DashboardPageProps {
  params: Promise<{ userId: string }>;
}

export default async function DashboardPage({ params }: DashboardPageProps) {
  const { userId: encryptedUserId } = await params;
  const userId = decryptId(encryptedUserId);

  if (!userId) notFound();

  // ตรวจสอบว่า session ตรงกับ userId ใน URL
  const sessionUserId = await getSessionUserId();
  if (sessionUserId === null || String(sessionUserId) !== userId) redirect('/login');

  // Server-side pre-fetching ทั้ง 3 queries พร้อมกัน
  const [userRes, enrollRes, subjectRes] = await Promise.all([
    supabase.from('users').select('users_id, users_name, users_profile_url').eq('users_id', sessionUserId).maybeSingle(),
    supabase.from('enroll').select('*, subject(subject_name, subject_detail)').eq('users_id', sessionUserId),
    supabase.from('subject').select('*').order('subject_id', { ascending: true }),
  ]);

  return (
    <DashboardClient
      userId={userId}
      encryptedUserId={encryptedUserId}
      initialUser={userRes.data}
      initialEnrollments={enrollRes.data}
      initialSubjects={subjectRes.data}
    />
  );
}
