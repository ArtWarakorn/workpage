'use client';

import Link from 'next/link';
import { useState } from 'react';
import Icon from '@/components/ui/Icon';
import { todayName } from '@/lib/deadline';
import { animateUpdate } from '@/lib/motion';
import { shortTime } from '@/lib/time';
import { DAYS, DAY_SHORT_TH, DAY_TH, type Day } from '@/types/models';
import type { ScheduleProps } from './Timetable';

/** รายวิชาทีละวัน สำหรับจอแคบ เปิดมาเจอวันนี้ก่อน */
export default function ScheduleList({ enrollments, detailHref, onEdit }: ScheduleProps) {
  const today = todayName();
  const [selected, setSelected] = useState<Day>(today);

  const itemsOf = (day: Day) =>
    enrollments
      .filter((e) => e.enroll_day === day)
      .sort((a, b) => (a.start_time ?? '').localeCompare(b.start_time ?? ''));

  const select = (day: Day) => animateUpdate(() => setSelected(day));

  const items = itemsOf(selected);
  const selectedIndex = DAYS.indexOf(selected);
  const nextDay = [...DAYS.slice(selectedIndex + 1), ...DAYS.slice(0, selectedIndex)].find(
    (day) => itemsOf(day).length > 0,
  );

  return (
    <div className="desk:hidden">
      <div role="group" aria-label="เลือกวัน" className="-mx-1.5 grid grid-cols-7 gap-0.5 sm:mx-0 sm:gap-1">
        {DAYS.map((day) => {
          const count = itemsOf(day).length;
          return (
            <button
              key={day}
              type="button"
              aria-pressed={selected === day}
              aria-label={`${DAY_TH[day]}${day === today ? ' วันนี้' : ''} ${count} วิชา`}
              onClick={() => select(day)}
              className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-lg font-semibold transition-[background-color,color,scale] duration-150 active:scale-95 aria-pressed:bg-blue aria-pressed:text-ink ${
                day === today ? 'text-white ring-2 ring-white ring-inset aria-pressed:ring-0' : 'text-mist'
              }`}
            >
              {DAY_SHORT_TH[day]}
              <span
                aria-hidden="true"
                className={`size-1.5 rounded-full ${count > 0 ? 'bg-current' : 'bg-transparent'}`}
              />
            </button>
          );
        })}
      </div>

      <h2 className="mt-6 mb-3 text-lg font-bold">
        {DAY_TH[selected]}
        {selected === today && ' (วันนี้)'}
      </h2>

      {items.length === 0 ? (
        <div>
          <p className="text-mist">ไม่มีเรียน</p>
          {nextDay && (
            <button
              type="button"
              className="min-h-11 text-sky underline underline-offset-4 active:text-white"
              onClick={() => select(nextDay)}
            >
              ดูวันถัดไปที่มีเรียน ({DAY_TH[nextDay]})
            </button>
          )}
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((enroll) => (
            <li
              key={enroll.subject_id}
              className="flex overflow-hidden rounded-[10px] bg-blue text-ink"
              style={{ viewTransitionName: `class-${enroll.subject_id}` }}
            >
              <Link
                href={detailHref(enroll.subject_id)}
                className="min-w-0 flex-1 py-3.5 pl-4 outline-ink -outline-offset-4 transition-colors active:bg-sky"
              >
                <span className="block text-lg leading-snug font-bold tabular-nums">
                  {shortTime(enroll.start_time)}-{shortTime(enroll.end_time)}
                </span>
                <span className="block font-bold">{enroll.subject_id}</span>
                <span className="block break-words">{enroll.subject?.subject_name}</span>
              </Link>
              <button
                type="button"
                className="grid w-14 shrink-0 place-items-center outline-ink -outline-offset-4 transition-colors active:bg-sky"
                onClick={() => onEdit(enroll)}
                aria-label={`แก้ไขวันและเวลาของ ${enroll.subject_id}`}
              >
                <Icon name="edit" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
