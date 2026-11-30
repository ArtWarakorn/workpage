import { notFound } from 'next/navigation';
import { requirePageUser } from '@/lib/session';
import { supabase } from '@/lib/supabase';
import { subjectIdSchema } from '@/lib/validation';
import DetailClient from './_components/DetailClient';

interface DetailPageProps {
  params: Promise<{ subjectId: string }>;
}

export default async function DetailPage({ params }: DetailPageProps) {
  const user = await requirePageUser();
  const parsed = subjectIdSchema.safeParse((await params).subjectId);
  if (!parsed.success) notFound();
  const subjectId = parsed.data;

  const [subjectRes, worksRes] = await Promise.all([
    supabase.from('subject').select('*').eq('subject_id', subjectId).maybeSingle(),
    supabase
      .from('work')
      .select('*, subject:subject_id(subject_name)')
      .eq('subject_id', subjectId)
      .eq('users_id', user.users_id)
      .order('work_date_end', { ascending: true }),
  ]);

  // query สำเร็จแต่ไม่มีวิชานี้
  if (!subjectRes.error && !subjectRes.data) notFound();

  return (
    <DetailClient
      user={user}
      subjectId={subjectId}
      initialSubject={subjectRes.data}
      initialWorks={worksRes.data}
    />
  );
}
