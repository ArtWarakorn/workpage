-- ระบบ admin: role และสถานะบัญชี รันซ้ำได้ และไม่ลบข้อมูลเดิม
begin;

alter table workpage.users add column if not exists role text not null default 'user';
alter table workpage.users add column if not exists is_active boolean not null default true;

do $$
begin
    -- ต้องระบุตาราง เพราะ schema อื่นในฐานข้อมูลเดียวกันอาจมี constraint ชื่อนี้
    if not exists (select 1 from pg_constraint where conname = 'users_role_check' and conrelid = 'workpage.users'::regclass) then
        alter table workpage.users add constraint users_role_check check (role in ('user', 'admin'));
    end if;
end $$;

-- ต้องมี admin ที่ใช้งานได้อย่างน้อยหนึ่งคนเสมอ ตรวจที่ฐานข้อมูลเพื่อกันสองคนถอดสิทธิ์กันพร้อมกัน
create or replace function workpage.keep_one_admin()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
    if old.role = 'admin' and old.is_active
       and (tg_op = 'DELETE' or new.role <> 'admin' or not new.is_active) then
        perform pg_advisory_xact_lock(hashtext('workpage.keep_one_admin'));
        if not exists (
            select 1 from workpage.users u
            where u.role = 'admin' and u.is_active and u.users_id <> old.users_id
        ) then
            raise exception 'last_admin' using errcode = 'WP001';
        end if;
    end if;
    if tg_op = 'DELETE' then
        return old;
    end if;
    return new;
end;
$$;

revoke all on function workpage.keep_one_admin() from public, anon, authenticated;

drop trigger if exists keep_one_admin on workpage.users;
create trigger keep_one_admin
    before update of role, is_active or delete on workpage.users
    for each row execute function workpage.keep_one_admin();

create index if not exists audit_log_event_idx on workpage.audit_log (event, id desc);

commit;

notify pgrst, 'reload schema';

-- ตั้ง admin คนแรก (ทำครั้งเดียว ใส่รหัสของบัญชีที่มีอยู่แล้ว):
--   update workpage.users set role = 'admin' where users_id = <รหัส>;
