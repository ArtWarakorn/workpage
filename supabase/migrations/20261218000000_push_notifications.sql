-- แจ้งเตือนแบบ push ตอนปิดเว็บ (Web Push) รันซ้ำได้ และไม่แก้หรือลบข้อมูลเดิม
begin;

-- 1) อุปกรณ์ที่เปิดรับแจ้งเตือน: endpoint เป็น URL ลับของ push service ใช้แทนตัวตนของเครื่อง
create table if not exists workpage.push_subscriptions (
    id         bigint generated always as identity primary key,
    users_id   integer not null references workpage.users(users_id) on delete cascade,
    endpoint   text not null unique,
    p256dh     text not null,
    auth       text not null,
    created_at timestamptz not null default now(),
    -- กัน endpoint ที่ไม่ใช่ https (server จะยิง request ไปที่ URL นี้ จึงตรวจซ้ำที่แอปด้วย allowlist)
    constraint push_endpoint_check check (char_length(endpoint) <= 1000 and endpoint like 'https://%'),
    -- กุญแจ base64url: p256dh = 65 byte (87 ตัว), auth = 16 byte (22 ตัว)
    constraint push_keys_check check (p256dh ~ '^[A-Za-z0-9_-]{87}$' and auth ~ '^[A-Za-z0-9_-]{22}$')
);
create index if not exists push_subscriptions_users_id_idx on workpage.push_subscriptions (users_id);

-- 2) บันทึกว่าส่งแจ้งเตือนประจำวันให้ใครแล้ว กัน cron ที่รันซ้ำส่งซ้ำ
create table if not exists workpage.push_reminder_log (
    users_id integer not null references workpage.users(users_id) on delete cascade,
    sent_on  date not null,
    primary key (users_id, sent_on)
);

-- 3) จำกัดไม่เกิน 10 เครื่องต่อบัญชี ตรวจที่ฐานข้อมูลเพื่อกันการสมัครพร้อมกันหลาย request
create or replace function workpage.limit_push_subscriptions()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
    perform pg_advisory_xact_lock(hashtext('workpage.push_subscriptions'), new.users_id);
    -- เครื่องเดิมของคนเดิมสมัครซ้ำ (upsert) ไม่นับเพิ่ม
    if exists (
        select 1 from workpage.push_subscriptions p
        where p.endpoint = new.endpoint and p.users_id = new.users_id
    ) then
        return new;
    end if;
    if (select count(*) from workpage.push_subscriptions p where p.users_id = new.users_id) >= 10 then
        raise exception 'push_limit' using errcode = 'WP003';
    end if;
    return new;
end;
$$;

revoke all on function workpage.limit_push_subscriptions() from public, anon, authenticated;

drop trigger if exists limit_push_subscriptions on workpage.push_subscriptions;
create trigger limit_push_subscriptions
    before insert on workpage.push_subscriptions
    for each row execute function workpage.limit_push_subscriptions();

-- 4) สิทธิ์: ปิด anon/authenticated ทั้งหมด service_role ได้เฉพาะคำสั่งที่แอปใช้
alter table workpage.push_subscriptions enable row level security;
alter table workpage.push_reminder_log  enable row level security;

revoke all on workpage.push_subscriptions, workpage.push_reminder_log from anon, authenticated, public;
revoke all on workpage.push_subscriptions, workpage.push_reminder_log from service_role;
grant select, insert, update, delete on workpage.push_subscriptions to service_role;
grant select, insert, delete on workpage.push_reminder_log to service_role;

commit;

notify pgrst, 'reload schema';
