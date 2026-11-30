import { requirePageAdmin } from '@/lib/session';
import { supabase } from '@/lib/supabase';
import AdminShell from '../_components/AdminShell';
import { adminMetadata } from '../_components/metadata';
import SubjectList from '../_components/SubjectList';

export const generateMetadata = adminMetadata;

export default async function AdminSubjectsPage() {
  const admin = await requirePageAdmin();
  const { data, error } = await supabase.from('subject').select('*').order('subject_id', { ascending: true });
  if (error) throw error;

  return (
    <AdminShell user={admin} current="/admin/subjects">
      <SubjectList subjects={data} />
    </AdminShell>
  );
}
