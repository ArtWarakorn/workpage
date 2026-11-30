import Link from 'next/link';
import { todayName } from '@/lib/deadline';
import { SLOT_MINUTES, formatSlot, getGridRange, shortTime, toMinutes } from '@/lib/time';
import { DAYS, DAY_TH, type Enrollment } from '@/types/models';

const SLOT_WIDTH = 132;

export interface ScheduleProps {
  enrollments: Enrollment[];
  detailHref: (subjectId: string) => string;
  onEdit: (enrollment: Enrollment) => void;
}

/** ตารางแบบเส้นเวลา สำหรับจอกว้าง */
export default function Timetable({ enrollments, detailHref, onEdit }: ScheduleProps) {
  const today = todayName();
  const { start, end } = getGridRange(enrollments);
  const slots = Array.from({ length: (end - start) / SLOT_MINUTES }, (_, i) => start + i * SLOT_MINUTES);
  const gridWidth = slots.length * SLOT_WIDTH;
  const toPx = (minutes: number) => (minutes / SLOT_MINUTES) * SLOT_WIDTH;

  return (
    <div className="hidden overflow-x-auto pb-2 desk:block">
      <div className="w-max pr-4">
        <div className="flex pl-24">
          {slots.map((slot) => (
            <span
              key={slot}
              style={{ width: SLOT_WIDTH }}
              className={`border-l border-line pb-2 pl-2 text-sm tabular-nums ${slot % 60 === 0 ? 'text-white' : 'text-mist'}`}
            >
              {formatSlot(slot)}
            </span>
          ))}
        </div>

        {DAYS.map((day) => (
          <div key={day} className="flex border-t border-line">
            <div className="sticky left-0 z-20 w-24 shrink-0 bg-black py-1.5 pr-3">
              <div
                aria-current={day === today ? 'date' : undefined}
                className={`flex h-full items-center rounded-md px-2.5 text-sm ${
                  day === today ? 'bg-white font-bold text-black' : 'text-mist'
                }`}
              >
                {DAY_TH[day]}
              </div>
            </div>

            <div
              className="relative h-20"
              style={{
                width: gridWidth,
                backgroundImage: 'linear-gradient(to right, var(--color-line) 1px, transparent 1px)',
                backgroundSize: `${SLOT_WIDTH}px 100%`,
              }}
            >
              {enrollments
                .filter((e) => e.enroll_day === day)
                .map((enroll) => {
                  if (!enroll.start_time || !enroll.end_time) return null;
                  const startMins = toMinutes(enroll.start_time);
                  const duration = Math.max(toMinutes(enroll.end_time) - startMins, SLOT_MINUTES);

                  return (
                    <div
                      key={enroll.subject_id}
                      className="absolute inset-y-1.5 flex overflow-hidden rounded-lg bg-sky text-black transition-colors focus-within:bg-sky-soft hover:bg-sky-soft"
                      style={{ left: toPx(startMins - start) + 1, width: toPx(duration) - 3 }}
                    >
                      <Link
                        href={detailHref(enroll.subject_id)}
                        title={enroll.subject?.subject_name}
                        className="flex min-w-0 flex-1 flex-col justify-center pl-2.5 leading-snug outline-black -outline-offset-4"
                      >
                        <span className="truncate font-bold">{enroll.subject_id}</span>
                        <span className="truncate text-sm">{enroll.subject?.subject_name}</span>
                        <span className="truncate text-sm tabular-nums">
                          {shortTime(enroll.start_time)}-{shortTime(enroll.end_time)}
                        </span>
                      </Link>
                      <button
                        type="button"
                        className="grid w-8 shrink-0 place-items-center outline-black -outline-offset-4 hover:bg-white"
                        onClick={() => onEdit(enroll)}
                        aria-label={`แก้ไขวันและเวลาของ ${enroll.subject_id}`}
                        title="แก้ไขวันและเวลา"
                      >
                        <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M4 20h4L19 9l-4-4L4 16v4Z" />
                        </svg>
                      </button>
                    </div>
                  );
                })}
            </div>
          </div>
        ))}
      </div>
      {enrollments.length === 0 && <p className="pt-5 text-mist">ยังไม่มีวิชาในตาราง เลือกวิชาด้านบนแล้วกดบันทึกวิชา</p>}
    </div>
  );
}
