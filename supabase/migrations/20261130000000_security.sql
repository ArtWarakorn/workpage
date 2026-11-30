-- Security hardening for schema workpage. รันซ้ำได้ และไม่ลบข้อมูลเดิม
begin;

-- 1) Sessions: เก็บเฉพาะ SHA-256 ของ token
create table if not exists workpage.sessions (
    token_hash   text primary key,
    users_id     integer not null references workpage.users(users_id) on delete cascade,
    created_at   timestamptz not null default now(),
    last_seen_at timestamptz not null default now(),
    expires_at   timestamptz not null,
    revoked_at   timestamptz
);
create index if not exists sessions_users_id_idx on workpage.sessions (users_id);

-- 2) Rate limit ที่ใช้ร่วมกันทุก instance ของ Vercel
create table if not exists workpage.rate_limits (
    key          text primary key,
    window_start timestamptz not null default now(),
    hits         integer not null default 1
);

create or replace function workpage.hit_rate_limit(p_key text, p_limit integer, p_window_seconds integer)
returns boolean
language sql
security invoker
set search_path = ''
as $$
    insert into workpage.rate_limits as r (key, window_start, hits)
    values (p_key, now(), 1)
    on conflict (key) do update set
        hits = case when r.window_start < now() - make_interval(secs => p_window_seconds) then 1 else r.hits + 1 end,
        window_start = case when r.window_start < now() - make_interval(secs => p_window_seconds) then now() else r.window_start end
    returning hits <= p_limit;
$$;

-- 3) Audit log: แอปเพิ่มและอ่านได้ แต่แก้หรือลบไม่ได้
create table if not exists workpage.audit_log (
    id         bigint generated always as identity primary key,
    created_at timestamptz not null default now(),
    event      text not null,
    users_id   integer,
    ip_hash    text,
    request_id text,
    detail     jsonb
);
create index if not exists audit_log_created_at_idx on workpage.audit_log (created_at);

-- 4) สิทธิ์: ปิด anon/authenticated ทั้งหมด เข้าได้ผ่าน server (service_role) เท่านั้น
alter table workpage.users       enable row level security;
alter table workpage.subject     enable row level security;
alter table workpage.work        enable row level security;
alter table workpage.enroll      enable row level security;
alter table workpage.sessions    enable row level security;
alter table workpage.rate_limits enable row level security;
alter table workpage.audit_log   enable row level security;

revoke all on all tables in schema workpage from anon, authenticated, public;
revoke all on all functions in schema workpage from anon, authenticated, public;
alter default privileges in schema workpage revoke all on tables from anon, authenticated;
alter default privileges in schema workpage revoke execute on functions from public;

revoke all on workpage.sessions, workpage.rate_limits, workpage.audit_log from service_role;
grant select, insert, update on workpage.sessions to service_role;
grant select, insert, update on workpage.rate_limits to service_role;
grant select, insert on workpage.audit_log to service_role;
grant execute on function workpage.hit_rate_limit(text, integer, integer) to service_role;
revoke truncate, references, trigger on workpage.users, workpage.subject, workpage.work, workpage.enroll from service_role;

-- 5) Integrity และความเร็ว (NOT VALID = ไม่ตรวจแถวเก่า ตรวจเฉพาะแถวที่เพิ่มหรือแก้)
create unique index if not exists users_name_unique_idx on workpage.users (lower(users_name));
create index if not exists work_user_subject_due_idx on workpage.work (users_id, subject_id, work_date_end);

do $$
begin
    if not exists (select 1 from pg_constraint where conname = 'enroll_schedule_check' and conrelid = 'workpage.enroll'::regclass) then
        alter table workpage.enroll add constraint enroll_schedule_check
            check (enroll_day in ('Mon','Tue','Wed','Thu','Fri','Sat','Sun') and end_time > start_time) not valid;
    end if;
    if not exists (select 1 from pg_constraint where conname = 'work_length_check' and conrelid = 'workpage.work'::regclass) then
        alter table workpage.work add constraint work_length_check
            check (char_length(work_title) between 1 and 200 and char_length(coalesce(work_detail, '')) <= 5000) not valid;
    end if;
end $$;

-- 6) Bucket รูปโปรไฟล์: เดิมรับ image/* (รวม SVG) และไม่จำกัดขนาด
update storage.buckets
set file_size_limit = 4194304,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
where id = 'profiles';

commit;

notify pgrst, 'reload schema';

-- ดูแลรักษา (รันเองหรือตั้ง pg_cron รายวัน):
--   delete from workpage.sessions    where expires_at   < now() - interval '30 days';
--   delete from workpage.rate_limits where window_start < now() - interval '1 day';
--   delete from workpage.audit_log   where created_at   < now() - interval '180 days';
