import { NextResponse } from 'next/server';
import { userRoute } from '@/lib/http';
import { supabase } from '@/lib/supabase';

export const GET = userRoute(async () => {
  const { data, error } = await supabase.from('subject').select('*').order('subject_id', { ascending: true });
  if (error) throw error;
  return NextResponse.json(data);
});
