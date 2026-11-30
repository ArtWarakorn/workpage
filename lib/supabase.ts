import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';

const url = process.env.SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceRoleKey) {
  throw new Error('ต้องตั้งค่า SUPABASE_URL และ SUPABASE_SERVICE_ROLE_KEY ใน .env.local');
}

// ใช้ service role key: import ได้เฉพาะโค้ดฝั่ง server
export const supabase = createClient<Database, 'workpage'>(url, serviceRoleKey, {
  db: { schema: 'workpage' },
});
