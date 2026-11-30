import { notFound, redirect } from 'next/navigation';
import { decryptId } from '@/lib/encryptId';
import { getSessionUserId } from '@/lib/session';
import { supabase } from '@/lib/supabase';
import DetailClient from './_components/DetailClient';

interface DetailPageProps {
  params: Promise<{ userId: string; subjectId: string }>;
}

export default async function DetailPage({ params }: DetailPageProps) {
  const { userId: encryptedUserId, subjectId: rawSubjectId } = await params;
  const subjectId = decodeURIComponent(rawSubjectId);
  const userId = decryptId(encryptedUserId);

  if (!userId) notFound();

  // ตรวจสอบว่า session ตรงกับ userId ใน URL
  const sessionUserId = await getSessionUserId();
  if (sessionUserId === null || String(sessionUserId) !== userId) redirect('/login');

  // Server-side pre-fetching
  const [subjectRes, worksRes] = await Promise.all([
    supabase.from('subject').select('*').eq('subject_id', subjectId).maybeSingle(),
    supabase
      .from('work')
      .select('*, subject:subject_id(subject_name)')
      .eq('subject_id', subjectId)
      .eq('users_id', sessionUserId)
      .order('work_date_end', { ascending: true }),
  ]);

  // query สำเร็จแต่ไม่มีวิชานี้
  if (!subjectRes.error && !subjectRes.data) notFound();

  return (
    <DetailClient
      userId={userId}
      encryptedUserId={encryptedUserId}
      subjectId={subjectId}
      initialSubject={subjectRes.data}
      initialWorks={worksRes.data}
    />
  );
}
