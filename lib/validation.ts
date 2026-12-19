import { z } from 'zod';
import { DAYS } from '@/types/models';
import { isValidTime, toMinutes } from './time';

const INVALID = 'ข้อมูลไม่ถูกต้อง';

export const subjectIdSchema = z.string(INVALID).regex(/^[A-Za-z0-9_-]{1,20}$/, 'รหัสวิชาไม่ถูกต้อง');
// รับเฉพาะเลขฐานสิบ (z.coerce รับ "0x2" และ "1e0" ด้วย) ไม่เกินขนาด integer ของ Postgres
const idSchema = z
  .string(INVALID)
  .regex(/^[1-9]\d{0,9}$/, INVALID)
  .transform(Number)
  .refine((id) => id <= 2147483647, INVALID);
export const workIdSchema = idSchema;
export const userIdSchema = idSchema;

const timeSchema = z.string(INVALID).refine(isValidTime, 'เวลาไม่ถูกต้อง');

export const scheduleSchema = z
  .strictObject(
    {
      subject_id: subjectIdSchema,
      enroll_day: z.enum(DAYS, 'วันไม่ถูกต้อง'),
      start_time: timeSchema,
      end_time: timeSchema,
    },
    INVALID,
  )
  .refine((s) => toMinutes(s.end_time) > toMinutes(s.start_time), 'เวลาออกต้องมากกว่าเวลาเริ่ม');

const workFields = {
  work_title: z.string(INVALID).trim().min(1, 'กรุณาใส่หัวข้องาน').max(200, 'หัวข้อยาวได้ไม่เกิน 200 ตัวอักษร'),
  work_date_end: z.iso.date('วันที่ส่งไม่ถูกต้อง').nullable(),
  work_detail: z.string(INVALID).max(5000, 'รายละเอียดยาวได้ไม่เกิน 5,000 ตัวอักษร').nullable(),
};

export const newWorkSchema = z.strictObject(
  { subject_id: subjectIdSchema, ...workFields, work_status: z.boolean(INVALID) },
  INVALID,
);

/** แก้หัวข้อ วันส่ง รายละเอียด (ย้ายวิชาไม่ได้ และไม่ยุ่งกับสถานะ) */
export const editWorkSchema = z.strictObject(workFields, INVALID);

export const workStatusSchema = z.strictObject({ work_status: z.boolean(INVALID) }, INVALID);

export const loginSchema = z.strictObject(
  {
    username: z.string('กรุณากรอกชื่อผู้ใช้และรหัสผ่าน').trim().min(1, 'กรุณากรอกชื่อผู้ใช้และรหัสผ่าน').max(100, INVALID),
    password: z.string('กรุณากรอกชื่อผู้ใช้และรหัสผ่าน').min(1, 'กรุณากรอกชื่อผู้ใช้และรหัสผ่าน').max(200, INVALID),
    push_endpoint: z.string().max(1000).optional().catch(undefined),
  },
  'กรุณากรอกชื่อผู้ใช้และรหัสผ่าน',
);

const COMMON_PASSWORDS = new Set([
  '12345678', '123456789', '1234567890', '0123456789', '87654321', '11111111', '00000000', '88888888',
  'password', 'password1', 'password123', 'passw0rd', 'p@ssw0rd', 'qwertyui', 'qwerty123', 'qwertyuiop',
  '1q2w3e4r', '1qaz2wsx', 'abc12345', 'abcd1234', 'asdfghjkl', 'iloveyou', 'admin123', 'administrator',
  'welcome1', 'letmein1', 'football', 'baseball', 'sunshine', 'princess', 'superman', 'workpage', 'student1',
]);

/** เน้นความยาวและไม่อยู่ในรายการยอดนิยม ไม่บังคับชนิดอักขระ (NIST 800-63B) */
export const newPasswordSchema = z
  .string(INVALID)
  .min(8, 'รหัสผ่านต้องยาวอย่างน้อย 8 ตัวอักษร')
  // bcrypt ใช้แค่ 72 byte แรก จึงไม่รับส่วนที่จะถูกตัดทิ้งเงียบๆ
  .refine((p) => new TextEncoder().encode(p).length <= 72, 'รหัสผ่านยาวเกินไป')
  .refine((p) => !COMMON_PASSWORDS.has(p.toLowerCase()), 'รหัสผ่านนี้เดาง่ายเกินไป');

export const usernameSchema = z
  .string(INVALID)
  .trim()
  .min(3, 'ชื่อผู้ใช้ต้องยาวอย่างน้อย 3 ตัวอักษร')
  .max(50, 'ชื่อผู้ใช้ยาวได้ไม่เกิน 50 ตัวอักษร')
  .regex(/^[\p{L}\p{M}\p{N}_. -]+$/u, 'ชื่อผู้ใช้มีอักขระที่ใช้ไม่ได้');

export const registerSchema = z
  .strictObject(
    {
      users_id: z.string(INVALID).regex(/^\d{1,9}$/, 'รหัสนักศึกษาต้องเป็นตัวเลขไม่เกิน 9 หลัก'),
      users_name: usernameSchema,
      password: newPasswordSchema,
    },
    INVALID,
  )
  .refine((r) => Number(r.users_id) > 0, 'รหัสนักศึกษาไม่ถูกต้อง')
  .refine((r) => !r.password.toLowerCase().includes(r.users_name.toLowerCase()), 'รหัสผ่านต้องไม่มีชื่อผู้ใช้อยู่ข้างใน')
  .refine((r) => r.password !== r.users_id, 'รหัสผ่านต้องไม่ใช่รหัสนักศึกษา');

export const adminUserActionSchema = z.discriminatedUnion(
  'action',
  [
    z.strictObject(
      {
        action: z.literal('role'),
        role: z.enum(['user', 'admin'], INVALID),
        password: z.string('กรุณากรอกรหัสผ่านของคุณ').min(1, 'กรุณากรอกรหัสผ่านของคุณ').max(200, INVALID),
      },
      INVALID,
    ),
    z.strictObject({ action: z.literal('active'), is_active: z.boolean(INVALID) }, INVALID),
    z.strictObject({ action: z.literal('logout') }, INVALID),
  ],
  INVALID,
);

const subjectFields = {
  subject_name: z.string(INVALID).trim().min(1, 'กรุณาใส่ชื่อวิชา').max(150, 'ชื่อวิชายาวได้ไม่เกิน 150 ตัวอักษร'),
  subject_detail: z.string(INVALID).trim().max(500, 'รายละเอียดยาวได้ไม่เกิน 500 ตัวอักษร').nullable(),
};

export const newSubjectSchema = z.strictObject(
  // ตัวพิมพ์ใหญ่เสมอ กัน csc350 กับ CSC350 เป็นคนละวิชา
  { subject_id: subjectIdSchema.toUpperCase(), ...subjectFields },
  INVALID,
);
export const editSubjectSchema = z.strictObject(subjectFields, INVALID);

/** ใช้ตอนเปลี่ยนรหัสผ่าน ให้เข้มเท่าตอนสมัคร (ชื่อเก่าที่สั้นกว่า 3 ตัวไม่นำมาตรวจ) */
export const isPersonalPassword = (password: string, userId: number, userName: string) =>
  password === String(userId) ||
  (userName.length >= 3 && password.toLowerCase().includes(userName.toLowerCase()));

export const changePasswordSchema = z
  .strictObject(
    {
      current_password: z.string(INVALID).min(1, 'กรุณากรอกรหัสผ่านปัจจุบัน').max(200, INVALID),
      new_password: newPasswordSchema,
    },
    INVALID,
  )
  .refine((c) => c.current_password !== c.new_password, 'รหัสผ่านใหม่ต้องไม่ซ้ำกับรหัสเดิม');

/** เปลี่ยนชื่อผู้ใช้ (ชื่อที่ใช้ login) ต้องยืนยันด้วยรหัสผ่านปัจจุบัน */
export const changeUsernameSchema = z.strictObject(
  {
    users_name: usernameSchema,
    current_password: z.string('กรุณากรอกรหัสผ่านปัจจุบัน').min(1, 'กรุณากรอกรหัสผ่านปัจจุบัน').max(200, INVALID),
  },
  INVALID,
);

// base64url ไม่มี padding: p256dh = 65 byte, auth = 16 byte (ตรงกับ check constraint ในฐานข้อมูล)
const base64url = (chars: number) => z.string(INVALID).regex(new RegExp(`^[A-Za-z0-9_-]{${chars}}$`), INVALID);

/** รูปแบบจาก PushSubscription.toJSON() ของ browser */
export const pushSubscriptionSchema = z.strictObject(
  {
    endpoint: z.url({ protocol: /^https$/, error: INVALID }).max(1000, INVALID),
    expirationTime: z.number(INVALID).nullable().optional(),
    keys: z.strictObject({ p256dh: base64url(87), auth: base64url(22) }, INVALID),
  },
  INVALID,
);

export const pushEndpointSchema = z.strictObject({ endpoint: z.string(INVALID).max(1000, INVALID) }, INVALID);
