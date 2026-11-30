'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Button, { buttonClass } from '@/components/ui/Button';
import DeadlineBadge from '@/components/ui/Badge';
import Icon from '@/components/ui/Icon';
import Tabs from '@/components/ui/Tabs';
import { useToast } from '@/components/ui/Toast';
import { useDismiss } from '@/components/useDismiss';
import { api } from '@/lib/api';
import { formatThaiDate } from '@/lib/date';
import { getDeadline, type Urgency } from '@/lib/deadline';
import { getErrorMessage } from '@/lib/errors';
import { animateUpdate } from '@/lib/motion';
import type { Subject, Work } from '@/types/models';

type Filter = 'all' | Extract<Urgency, 'overdue' | 'today' | 'soon'>;

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'ทั้งหมด' },
  { value: 'overdue', label: 'เลยกำหนด' },
  { value: 'today', label: 'ส่งวันนี้' },
  { value: 'soon', label: '1-3 วัน' },
];

interface NotificationCenterProps {
  /** เรียกหลังบันทึกสถานะงานสำเร็จ */
  onWorkUpdated?: () => void;
  /** ชื่อวิชา ใช้เมื่อ API ไม่ได้ join ชื่อมาให้ */
  subjects?: Subject[];
  /** เปลี่ยนค่าเมื่อมีการแก้งานจากที่อื่น เพื่อโหลดใหม่ */
  refreshKey?: number;
}

export default function NotificationCenter({
  onWorkUpdated,
  subjects = [],
  refreshKey = 0,
}: NotificationCenterProps) {
  const [works, setWorks] = useState<Work[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const wrapperRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const toast = useToast();
  const close = useCallback(() => setIsOpen(false), []);
  useDismiss(wrapperRef, isOpen, close);

  useEffect(() => {
    let active = true;
    api<Work[]>('/api/work')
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
  }, [refreshKey]);

  const subjectNames = useMemo(() => new Map(subjects.map((s) => [s.subject_id, s.subject_name])), [subjects]);

  const setStatus = (workId: number, status: boolean) =>
    setWorks((prev) => prev.map((w) => (w.work_id === workId ? { ...w, work_status: status } : w)));

  // Optimistic update: เปลี่ยนหน้าจอก่อน แล้วย้อนกลับเฉพาะงานนั้นถ้าบันทึกไม่สำเร็จ
  const saveStatus = async (workId: number, sent: boolean) => {
    setError('');
    animateUpdate(() => setStatus(workId, sent));
    try {
      await api(`/api/work/${workId}`, { method: 'PATCH', body: { work_status: sent } });
      onWorkUpdated?.();
      // ล้าง cache ของ router ไม่งั้นกดย้อนกลับแล้วจะเห็นข้อมูลก่อนแก้
      router.refresh();
      if (sent) toast('บันทึกว่าส่งแล้ว', () => saveStatus(workId, false));
    } catch (err) {
      setStatus(workId, !sent);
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
  return (
    <div ref={wrapperRef} className="relative">
      <button
        type="button"
        className="relative grid size-11 shrink-0 place-items-center rounded-lg transition-colors hover:bg-raised"
        onClick={() => setIsOpen((open) => !open)}
        aria-expanded={isOpen}
        aria-label={total > 0 ? `การแจ้งเตือนงาน ${total} รายการ` : 'การแจ้งเตือนงาน'}
      >
        <Icon name="bell" />
        {total > 0 && (
          <span className="absolute top-0 right-0 grid h-5 min-w-5 place-items-center rounded-full bg-unsent px-1 text-xs font-bold text-ink tabular-nums">
            {total > 99 ? '99+' : total}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="fixed inset-x-3 top-[calc(4.5rem+env(safe-area-inset-top))] z-40 flex max-h-[calc(100dvh-6rem)] origin-top-right animate-drop flex-col overflow-hidden rounded-2xl border border-line bg-base desk:absolute desk:inset-x-auto desk:top-13 desk:right-0 desk:w-[27rem]">
          <div className="px-4 pt-4">
            <h2 className="mb-1 text-lg font-bold">งานที่ต้องรีบส่ง</h2>
            <Tabs
              name="notif"
              label="กรองงานที่ต้องรีบส่ง"
              items={FILTERS.map((f) => ({ ...f, count: countOf(f.value) }))}
              value={filter}
              onChange={setFilter}
            />
            {error && (
              <p role="alert" className="mt-3 text-sm text-unsent">
                {error}
              </p>
            )}
          </div>

          <div className="overflow-y-auto overscroll-contain p-4">
            {loading ? (
              <p className="py-6 text-mist">กำลังโหลดการแจ้งเตือน...</p>
            ) : displayTasks.length === 0 ? (
              <p className="py-6 text-mist">ไม่มีงานที่ต้องรีบส่งในหมวดนี้</p>
            ) : (
              <ul className="flex flex-col gap-3">
                {displayTasks.map((task) => (
                  <li key={task.work_id} className="rounded-xl border-2 border-unsent bg-sunken p-4">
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
                      <span className="text-sm text-mist tabular-nums">กำหนดส่ง {task.work_date_end && formatThaiDate(task.work_date_end)}</span>
                      <div className="grid w-full grid-cols-[1fr_auto] gap-2 desk:flex desk:w-auto">
                        <Button variant="secondary" className="text-sm" onClick={() => saveStatus(task.work_id, true)}>
                          บันทึกว่าส่งแล้ว
                        </Button>
                        <Link
                          href={`/dashboard/detail/${encodeURIComponent(task.subject_id)}`}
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
  );
}
