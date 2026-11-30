import Link from 'next/link';
import Button, { buttonClass } from '@/components/ui/Button';
import { todayName } from '@/lib/deadline';
import { shortTime } from '@/lib/time';
import { DAYS, DAY_TH } from '@/types/models';
import type { ScheduleProps } from './Timetable';

/** รายการแยกตามวัน สำหรับจอแคบ */
export default function ScheduleList({ enrollments, detailHref, onEdit }: ScheduleProps) {
  const today = todayName();

  if (enrollments.length === 0) {
    return <p className="text-mist desk:hidden">ยังไม่มีวิชาในตาราง กดเพิ่มวิชาในตารางเพื่อเริ่มต้น</p>;
  }

  return (
    <div className="flex flex-col gap-7 desk:hidden">
      {DAYS.map((day) => {
        const items = enrollments
          .filter((e) => e.enroll_day === day)
          .sort((a, b) => (a.start_time ?? '').localeCompare(b.start_time ?? ''));
        if (items.length === 0) return null;

        return (
          <section key={day}>
            <h2 className="mb-2 font-bold">
              {day === today ? (
                <span className="rounded-md bg-white px-2.5 py-1 text-black">{DAY_TH[day]} วันนี้</span>
              ) : (
                DAY_TH[day]
              )}
            </h2>
            <ul className="flex flex-col gap-2">
              {items.map((enroll) => (
                <li key={enroll.subject_id} className="border-l-4 border-sky bg-panel py-3 pr-3 pl-4">
                  <p className="text-sm text-sky tabular-nums">
                    {shortTime(enroll.start_time)}-{shortTime(enroll.end_time)}
                  </p>
                  <p className="font-bold">{enroll.subject_id}</p>
                  <p className="text-mist">{enroll.subject?.subject_name}</p>
                  <div className="mt-3 flex gap-2">
                    <Link className={buttonClass('primary', 'flex-1')} href={detailHref(enroll.subject_id)}>
                      ดูงาน
                    </Link>
                    <Button variant="secondary" onClick={() => onEdit(enroll)}>
                      แก้ไขเวลา
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
