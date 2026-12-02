-- กันเวลาเรียนทับกันที่ฐานข้อมูล แม้ส่ง request พร้อมกัน (race condition)
-- รันซ้ำได้ และไม่แก้แถวเดิม (แถวที่ทับกันอยู่แล้วจะยังอยู่ แต่แก้เวลาให้ทับต่อไม่ได้)
begin;

create or replace function workpage.prevent_enroll_overlap()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
    if new.enroll_day is null or new.start_time is null or new.end_time is null then
        return new;
    end if;

    -- ล็อกต่อผู้ใช้ รายการที่เข้ามาพร้อมกันจึงต้องรอกัน คนหลังจะเห็นแถวของคนแรก
    perform pg_advisory_xact_lock(hashtext('workpage.enroll'), new.users_id);

    if exists (
        select 1 from workpage.enroll e
        where e.users_id = new.users_id
          and e.subject_id <> new.subject_id
          and e.enroll_day = new.enroll_day
          and e.start_time is not null
          and e.end_time is not null
          and new.start_time < e.end_time
          and new.end_time > e.start_time
    ) then
        raise exception 'enroll_overlap' using errcode = 'WP002';
    end if;
    return new;
end;
$$;

revoke all on function workpage.prevent_enroll_overlap() from public, anon, authenticated;

drop trigger if exists prevent_enroll_overlap on workpage.enroll;
create trigger prevent_enroll_overlap
    before insert or update of subject_id, enroll_day, start_time, end_time on workpage.enroll
    for each row execute function workpage.prevent_enroll_overlap();

commit;

notify pgrst, 'reload schema';
