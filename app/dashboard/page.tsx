import { requirePageUser } from '@/lib/session';
import { supabase } from '@/lib/supabase';
import DashboardClient from './_components/DashboardClient';

export default async function DashboardPage() {
  const user = await requirePageUser();

  const [enrollRes, subjectRes] = await Promise.all([
    supabase.from('enroll').select('*, subject(subject_name, subject_detail)').eq('users_id', user.users_id),
    supabase.from('subject').select('*').order('subject_id', { ascending: true }),
  ]);

  return <DashboardClient user={user} initialEnrollments={enrollRes.data} initialSubjects={subjectRes.data} />;
}
