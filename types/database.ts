// Type ของ schema "workpage" (อ้างอิงจาก database.db)
// ใช้ type ไม่ใช่ interface เพราะ supabase-js ต้องการ index signature
type UserRow = {
  users_id: number;
  users_name: string;
  password: string;
  users_profile_url: string | null;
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
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
  };
};
