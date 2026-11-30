import type { Database } from './database';

type Tables = Database['workpage']['Tables'];

export type PublicUser = Omit<Tables['users']['Row'], 'password'>;

export type Role = PublicUser['role'];

export type Subject = Tables['subject']['Row'];

export type AuditEntry = Tables['audit_log']['Row'];

export type Enrollment = Tables['enroll']['Row'] & {
  subject?: Pick<Subject, 'subject_name' | 'subject_detail'> | null;
};

export type Work = Tables['work']['Row'] & {
  subject?: Pick<Subject, 'subject_name'> | null;
};

export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;
export type Day = (typeof DAYS)[number];

export const DAY_TH: Record<Day, string> = {
  Mon: 'จันทร์',
  Tue: 'อังคาร',
  Wed: 'พุธ',
  Thu: 'พฤหัส',
  Fri: 'ศุกร์',
  Sat: 'เสาร์',
  Sun: 'อาทิตย์',
};

export const DAY_SHORT_TH: Record<Day, string> = {
  Mon: 'จ.',
  Tue: 'อ.',
  Wed: 'พ.',
  Thu: 'พฤ.',
  Fri: 'ศ.',
  Sat: 'ส.',
  Sun: 'อา.',
};

export function isDay(value: unknown): value is Day {
  return DAYS.some((day) => day === value);
}
