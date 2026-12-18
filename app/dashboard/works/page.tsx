import type { Metadata } from 'next';
import { requirePageUser } from '@/lib/session';
import { supabase } from '@/lib/supabase';
import WorksClient from './_components/WorksClient';

export const metadata: Metadata = { title: 'งานทั้งหมด' };

export default async function WorksPage() {
  const user = await requirePageUser();
  const { data } = await supabase
    .from('work')
    .select('*, subject:subject_id (subject_name)')
    .eq('users_id', user.users_id)
    .order('work_date_end', { ascending: true });

  return <WorksClient user={user} initialWorks={data} />;
}
