'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import Button, { buttonClass } from '@/components/ui/Button';
import DeadlineBadge from '@/components/ui/Badge';
import { iconButtonClass } from '@/components/AppHeader';
import { api } from '@/lib/api';
import { getDeadline, type Urgency } from '@/lib/deadline';
import { getErrorMessage } from '@/lib/errors';
import type { Subject, Work } from '@/types/models';

type Filter = 'all' | Extract<Urgency, 'overdue' | 'today' | 'soon'>;

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'ทั้งหมด' },
  { value: 'overdue', label: 'เลยกำหนด' },
  { value: 'today', label: 'ส่งวันนี้' },
  { value: 'soon', label: 'ส่งใน 1-3 วัน' },
];

interface NotificationCenterProps {
  userId: string;
  encryptedUserId: string;
  /** เรียกหลังบันทึกสถานะงานสำเร็จ */
  onWorkUpdated?: () => void;
  /** ชื่อวิชา ใช้เมื่อ API ไม่ได้ join ชื่อมาให้ */
  subjects?: Subject[];
  /** เปลี่ยนค่าเมื่อมีการแก้งานจากที่อื่น เพื่อโหลดใหม่ */
  refreshKey?: number;
}

export default function NotificationCenter({
  userId,
  encryptedUserId,
  onWorkUpdated,
  subjects = [],
  refreshKey = 0,
}: NotificationCenterProps) {
  const [works, setWorks] = useState<Work[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    api<Work[]>(`/api/work?userId=${userId}`)
      .then((data) => {
        if (!active) return;
        setWorks(data);
        setError('');
      })
      .catch((err: unknown) => {
        if (active) setError(getErrorMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [userId, refreshKey]);

  // ปิดเมื่อคลิกข้างนอกหรือกด Esc
  useEffect(() => {
    if (!isOpen) return;
    const handlePointer = (e: MouseEvent) => {
      if (e.target instanceof Node && !wrapperRef.current?.contains(e.target)) setIsOpen(false);
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handlePointer);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handlePointer);
      document.removeEventListener('keydown', handleKey);
    };
  }, [isOpen]);

  const subjectNames = useMemo(() => new Map(subjects.map((s) => [s.subject_id, s.subject_name])), [subjects]);

  const setStatus = (workId: number, status: boolean) =>
    setWorks((prev) => prev.map((w) => (w.work_id === workId ? { ...w, work_status: status } : w)));

  // Optimistic update: เปลี่ยนหน้าจอก่อน แล้วย้อนกลับเฉพาะงานนั้นถ้าบันทึกไม่สำเร็จ
  const handleMarkDone = async (workId: number) => {
    setError('');
    setStatus(workId, true);
    try {
      await api(`/api/work/${workId}`, { method: 'PATCH', body: { work_status: true } });
      onWorkUpdated?.();
    } catch (err) {
      setStatus(workId, false);
      setError(getErrorMessage(err));
    }
  };

  const urgentTasks = works
    .filter((w) => !w.work_status)
    .map((w) => ({
      ...w,
      deadline: getDeadline(w.work_date_end),
      subjectName: w.subject?.subject_name || subjectNames.get(w.subject_id) || '',
    }))
    .filter((t) => t.deadline.urgency === 'overdue' || t.deadline.urgency === 'today' || t.deadline.urgency === 'soon')
    .sort((a, b) => (a.deadline.diffDays ?? 0) - (b.deadline.diffDays ?? 0));

  const countOf = (value: Filter) =>
    value === 'all' ? urgentTasks.length : urgentTasks.filter((t) => t.deadline.urgency === value).length;

  const total = urgentTasks.length;
  const displayTasks = filter === 'all' ? urgentTasks : urgentTasks.filter((t) => t.deadline.urgency === filter);
  const summary = FILTERS.filter((f) => f.value !== 'all' && countOf(f.value) > 0)
    .map((f) => `${f.label} ${countOf(f.value)} งาน`)
    .join(', ');

  return (
    <>
      <div ref={wrapperRef} className="relative">
        <button
          type="button"
          className={`relative ${iconButtonClass}`}
          onClick={() => setIsOpen((open) => !open)}
          aria-expanded={isOpen}
          aria-label={total > 0 ? `การแจ้งเตือนงาน ${total} รายการ` : 'การแจ้งเตือนงาน'}
        >
          <svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
            <path d="M13.73 21a2 2 0 0 1-3.46 0" />
          </svg>
          {total > 0 && (
            <span className="absolute -top-1.5 -right-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-sky px-1 text-xs font-bold text-black tabular-nums">
              {total > 99 ? '99+' : total}
            </span>
          )}
        </button>

        {isOpen && (
          <div className="fixed inset-x-3 top-[calc(4.5rem+env(safe-area-inset-top))] z-40 flex max-h-[75dvh] animate-pop flex-col rounded-2xl border border-line bg-panel desk:absolute desk:inset-x-auto desk:top-14 desk:right-0 desk:w-[27rem]">
            <div className="border-b border-line p-4">
              <h2 className="text-lg font-bold">งานที่ต้องรีบส่ง</h2>
              <div className="mt-3 flex flex-wrap gap-1">
                {FILTERS.map(({ value, label }) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={filter === value}
                    onClick={() => setFilter(value)}
                    className="min-h-9 rounded-md px-2.5 text-sm text-mist tabular-nums hover:text-white aria-pressed:bg-white aria-pressed:font-semibold aria-pressed:text-black"
                  >
                    {label} {countOf(value)}
                  </button>
                ))}
              </div>
              {error && (
                <p role="alert" className="mt-3 text-sm text-danger">
                  {error}
                </p>
              )}
            </div>

            <div className="overflow-y-auto px-4">
              {loading ? (
                <p className="py-8 text-mist">กำลังโหลดการแจ้งเตือน...</p>
              ) : displayTasks.length === 0 ? (
                <p className="py-8 text-mist">ไม่มีงานที่ต้องรีบส่งในหมวดนี้</p>
              ) : (
                <ul className="divide-y divide-line">
                  {displayTasks.map((task) => (
                    <li key={task.work_id} className="py-4">
                      <div className="flex items-start justify-between gap-3">
                        <p className="min-w-0 font-semibold break-words">{task.work_title}</p>
                        <DeadlineBadge deadline={task.deadline} />
                      </div>
                      <p className="mt-0.5 text-sm text-mist">
                        {task.subject_id} {task.subjectName}
                      </p>
                      {task.work_detail && (
                        <p className="mt-1 line-clamp-2 text-sm break-words text-mist">{task.work_detail}</p>
                      )}
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm text-mist tabular-nums">กำหนดส่ง {task.work_date_end}</span>
                        <div className="flex gap-2">
                          <Button variant="secondary" className="text-sm" onClick={() => handleMarkDone(task.work_id)}>
                            เสร็จแล้ว
                          </Button>
                          <Link
                            href={`/dashboard/${encryptedUserId}/detail/${encodeURIComponent(task.subject_id)}`}
                            className={buttonClass('primary', 'text-sm')}
                            onClick={() => setIsOpen(false)}
                          >
                            ดูงาน
                          </Link>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </div>

      {/* แถบเตือนอยู่แถวที่สองของ header จึงไม่บังเนื้อหา */}
      {!bannerDismissed && total > 0 && (
        <div className="-mx-4 flex basis-[calc(100%+2rem)] items-center gap-2 border-t border-line px-4 py-1 text-sm desk:-mx-6 desk:basis-[calc(100%+3rem)] desk:px-6">
          <p className="min-w-0 flex-1">{summary}</p>
          <Button variant="quiet" className="px-2" onClick={() => setBannerDismissed(true)}>
            ซ่อน
          </Button>
        </div>
      )}
    </>
  );
}
