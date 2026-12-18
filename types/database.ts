// Type ของ schema "workpage" (อ้างอิงจาก database.db)
// ใช้ type ไม่ใช่ interface เพราะ supabase-js ต้องการ index signature
type UserRow = {
  users_id: number;
  users_name: string;
  password: string;
  users_profile_url: string | null;
  role: 'user' | 'admin';
  is_active: boolean;
};

type SubjectRow = {
  subject_id: string;
  subject_name: string;
  subject_detail: string | null;
};

type WorkRow = {
  work_id: number;
  work_title: string;
  work_date_start: string | null;
  work_date_end: string | null;
  work_detail: string | null;
  work_status: boolean | null;
  subject_id: string;
  users_id: number | null;
};

type EnrollRow = {
  users_id: number;
  subject_id: string;
  enroll_day: string | null;
  start_time: string | null;
  end_time: string | null;
};

type SessionRow = {
  token_hash: string;
  users_id: number;
  created_at: string;
  last_seen_at: string;
  expires_at: string;
  revoked_at: string | null;
};

type RateLimitRow = {
  key: string;
  window_start: string;
  hits: number;
};

type AuditRow = {
  id: number;
  created_at: string;
  event: string;
  users_id: number | null;
  ip_hash: string | null;
  request_id: string | null;
  detail: { [key: string]: string | number | boolean | null } | null;
};

type PushSubscriptionRow = {
  id: number;
  users_id: number;
  endpoint: string;
  p256dh: string;
  auth: string;
  created_at: string;
};

type PushReminderLogRow = {
  users_id: number;
  sent_on: string;
};

type Relation<Name extends string, Column extends string, Table extends string> = {
  foreignKeyName: Name;
  columns: [Column];
  isOneToOne: false;
  referencedRelation: Table;
  referencedColumns: [Column];
};

export type Database = {
  workpage: {
    Tables: {
      users: {
        Row: UserRow;
        Insert: Pick<UserRow, 'users_name' | 'password'> & Partial<UserRow>;
        Update: Partial<UserRow>;
        Relationships: [];
      };
      subject: {
        Row: SubjectRow;
        Insert: Pick<SubjectRow, 'subject_id' | 'subject_name'> & Partial<SubjectRow>;
        Update: Partial<SubjectRow>;
        Relationships: [];
      };
      work: {
        Row: WorkRow;
        Insert: Pick<WorkRow, 'work_title' | 'subject_id'> & Partial<WorkRow>;
        Update: Partial<WorkRow>;
        Relationships: [
          Relation<'work_subject_id_fkey', 'subject_id', 'subject'>,
          Relation<'work_users_id_fkey', 'users_id', 'users'>,
        ];
      };
      enroll: {
        Row: EnrollRow;
        Insert: Pick<EnrollRow, 'users_id' | 'subject_id'> & Partial<EnrollRow>;
        Update: Partial<EnrollRow>;
        Relationships: [
          Relation<'enroll_subject_id_fkey', 'subject_id', 'subject'>,
          Relation<'enroll_users_id_fkey', 'users_id', 'users'>,
        ];
      };
      sessions: {
        Row: SessionRow;
        Insert: Pick<SessionRow, 'token_hash' | 'users_id' | 'expires_at'> & Partial<SessionRow>;
        Update: Partial<SessionRow>;
        Relationships: [Relation<'sessions_users_id_fkey', 'users_id', 'users'>];
      };
      rate_limits: {
        Row: RateLimitRow;
        Insert: Pick<RateLimitRow, 'key'> & Partial<RateLimitRow>;
        Update: Partial<RateLimitRow>;
        Relationships: [];
      };
      push_subscriptions: {
        Row: PushSubscriptionRow;
        Insert: Pick<PushSubscriptionRow, 'users_id' | 'endpoint' | 'p256dh' | 'auth'> & Partial<Omit<PushSubscriptionRow, 'id'>>;
        Update: Partial<Omit<PushSubscriptionRow, 'id'>>;
        Relationships: [Relation<'push_subscriptions_users_id_fkey', 'users_id', 'users'>];
      };
      push_reminder_log: {
        Row: PushReminderLogRow;
        Insert: PushReminderLogRow;
        Update: Record<string, never>;
        Relationships: [Relation<'push_reminder_log_users_id_fkey', 'users_id', 'users'>];
      };
      audit_log: {
        Row: AuditRow;
        Insert: Pick<AuditRow, 'event'> & Partial<Omit<AuditRow, 'id'>>;
        Update: Record<string, never>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      hit_rate_limit: {
        Args: { p_key: string; p_limit: number; p_window_seconds: number };
        Returns: boolean;
      };
      refund_rate_limit: {
        Args: { p_key: string };
        Returns: undefined;
      };
    };
  };
};
