import CryptoJS from 'crypto-js';

function getSecret(): string {
  const secret = process.env.ENCRYPT_SECRET || process.env.NEXT_PUBLIC_ENCRYPT_SECRET;
  if (!secret) throw new Error('ต้องตั้งค่า ENCRYPT_SECRET ใน .env.local');
  return secret;
}

/**
 * เข้ารหัส userId → ได้ ciphertext สำหรับใช้ใน URL
 * ใช้ encodeURIComponent() เพื่อให้ URL-safe (แทน +, /, = ใน AES output)
 */
export function encryptId(userId: string | number): string {
  const encrypted = CryptoJS.AES.encrypt(String(userId), getSecret()).toString();
  return encodeURIComponent(encrypted);
}

/**
 * ถอดรหัส ciphertext จาก URL → ได้ userId จริง (เป็น string)
 * ถ้าถอดรหัสไม่ได้ คืนค่า null
 */
export function decryptId(encryptedId: string): string | null {
  const secret = getSecret();
  try {
    const decoded = decodeURIComponent(encryptedId);
    const bytes = CryptoJS.AES.decrypt(decoded, secret);
    return bytes.toString(CryptoJS.enc.Utf8) || null;
  } catch {
    return null;
  }
}
