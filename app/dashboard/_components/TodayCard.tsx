'use client';

import Link from 'next/link';
import { useSyncExternalStore } from 'react';
import { nowMinutesInThailand, todayName } from '@/lib/deadline';
import { shortTime, toMinutes } from '@/lib/time';
import { DAY_TH, type Enrollment } from '@/types/models';

// นาฬิกาที่อัปเดตทุก 15 วินาที ฝั่ง server ได้ null เพราะเวลาไม่ตรงกับ browser (กัน hydration ไม่ตรง)
const subscribe = (onChange: () => void) => {
  const id = setInterval(onChange, 15_000);
  return () => clearInterval(id);
};
const getMinute = () => Math.floor(Date.now() / 60_000);
const useMinute = () => useSyncExternalStore(subscribe, getMinute, () => null);

function duration(minutes: number): string {
  if (minutes < 60) return `${minutes} นาที`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours} ชม. ${rest} นาที` : `${hours} ชม.`;
}

interface TodayCardProps {
  enrollments: Enrollment[];
  detailHref: (subjectId: string) => string;
}

export default function TodayCard({ enrollments, detailHref }: TodayCardProps) {
  const minute = useMinute();
  if (minute === null) return <div className="mb-6 h-32 rounded-xl border border-line bg-sunken" aria-hidden="true" />;

  const today = todayName();
  const now = nowMinutesInThailand();
  const classes = enrollments
    .filter((e) => e.enroll_day === today && e.start_time && e.end_time)
    .map((e) => ({ ...e, start: toMinutes(e.start_time!), end: toMinutes(e.end_time!) }))
    .sort((a, b) => a.start - b.start);

  const current = classes.find((c) => c.start <= now && now < c.end);
  const next = classes.find((c) => c.start > now);
  const subjectLabel = (c: (typeof classes)[number]) =>
    `${c.subject_id}${c.subject?.subject_name ? ` ${c.subject.subject_name}` : ''}`;

  let headline: string;
  let detail = '';
  if (classes.length === 0) {
    headline = 'วันนี้ไม่มีเรียน';
  } else if (current) {
    headline = `กำลังเรียน ${subjectLabel(current)}`;
    detail = `เลิก ${shortTime(current.end_time)} · เหลืออีก ${duration(current.end - now)}`;
    if (next) detail += ` · คาบถัดไป ${next.subject_id} ${shortTime(next.start_time)}`;
  } else if (next) {
    headline = `คาบถัดไป ${subjectLabel(next)}`;
    detail = `เริ่ม ${shortTime(next.start_time)} · อีก ${duration(next.start - now)}`;
  } else {
    headline = 'วันนี้เรียนครบแล้ว';
  }

  return (
    <section aria-label="วันนี้เรียนอะไร" className="mb-6 rounded-xl border border-line bg-sunken p-4 desk:p-5">
      <p className="text-sm text-mist">วันนี้ วัน{DAY_TH[today]}</p>
      <p className="mt-1 text-lg font-semibold break-words desk:text-xl">{headline}</p>
      {detail && <p className="mt-0.5 text-sky tabular-nums">{detail}</p>}
      {classes.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2">
          {classes.map((c) => {
            const state = c.end <= now ? 'past' : c === current ? 'now' : 'later';
            return (
              <li key={c.subject_id}>
                <Link
                  href={detailHref(c.subject_id)}
                  aria-current={state === 'now' ? 'true' : undefined}
                  className={`inline-flex min-h-9 items-center gap-2 rounded-md px-3 text-sm tabular-nums transition-colors ${
                    state === 'now'
                      ? 'bg-blue font-semibold text-ink'
                      : state === 'past'
                        ? 'bg-raised text-mist line-through decoration-1'
                        : 'bg-raised text-white hover:bg-line'
                  }`}
                >
                  {shortTime(c.start_time)}-{shortTime(c.end_time)} {c.subject_id}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
