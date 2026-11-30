import 'server-only';

function required(name: 'SUPABASE_URL' | 'SUPABASE_SERVICE_ROLE_KEY' | 'ENCRYPT_SECRET'): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}`);
  return value;
}

/** กุญแจสำหรับ HMAC อ่านตอนใช้งาน เพื่อให้ build ได้โดยไม่ต้องมีความลับจริง */
export function getSecret(): string {
  const secret = required('ENCRYPT_SECRET');
  if (secret.length < 32) throw new Error('ENCRYPT_SECRET must be at least 32 characters');
  return secret;
}

export const supabaseUrl = required('SUPABASE_URL');
export const supabaseServiceRoleKey = required('SUPABASE_SERVICE_ROLE_KEY');
