import 'server-only';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import { supabaseServiceRoleKey, supabaseUrl } from './env';

// ใช้ service role key: import ได้เฉพาะโค้ดฝั่ง server
export const supabase = createClient<Database, 'workpage'>(supabaseUrl, supabaseServiceRoleKey, {
  db: { schema: 'workpage' },
  auth: { persistSession: false, autoRefreshToken: false },
});
