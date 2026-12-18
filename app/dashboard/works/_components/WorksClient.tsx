'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import AppHeader from '@/components/AppHeader';
import NotificationCenter from '@/components/notifications/NotificationCenter';
import { FormError } from '@/components/ui/Field';
import Icon from '@/components/ui/Icon';
import Tabs from '@/components/ui/Tabs';
import { useToast } from '@/components/ui/Toast';
import WorkCard from '@/components/work/WorkCard';
import WorkFormModal from '@/components/work/WorkFormModal';
import { api } from '@/lib/api';
import { getDeadline, todayName } from '@/lib/deadline';
import { getErrorMessage } from '@/lib/errors';
import { animateUpdate } from '@/lib/motion';
import { DAYS, type PublicUser, type Work } from '@/types/models';

type Filter = 'pending' | 'overdue' | 'today' | 'week' | 'done';

const FILTER_LABELS: Record<Filter, string> = {
  pending: 'ยังไม่ส่ง',
  overdue: 'เลยกำหนด',
  today: 'ส่งวันนี้',
  week: 'สัปดาห์นี้',
  done: 'ส่งแล้ว',
};

const EMPTY_TEXT: Record<Filter, string> = {
  pending: 'ส่งครบทุกงานแล้ว',
  overdue: 'ไม่มีงานที่เลยกำหนด',
  today: 'ไม่มีงานที่ต้องส่งวันนี้',
  week: 'ไม่มีงานที่ต้องส่งภายในสัปดาห์นี้',
  done: 'ยังไม่มีงานที่ส่งแล้ว',
};

/** สัปดาห์นี้ = วันนี้ถึงวันอาทิตย์ */
function matches(filter: Filter, work: Work, daysLeftInWeek: number): boolean {
  const sent = Boolean(work.work_status);
  if (filter === 'done') return sent;
  if (sent) return false;
  if (filter === 'pending') return true;
  const diff = getDeadline(work.work_date_end).diffDays;
  if (diff === null) return false;
  if (filter === 'overdue') return diff < 0;
  if (filter === 'today') return diff === 0;
  return diff >= 0 && diff <= daysLeftInWeek;
}

interface WorksClientProps {
  user: PublicUser;
  /** null = ดึงจาก server ไม่สำเร็จ ให้ client ลองใหม่ */
  initialWorks: Work[] | null;
}

export default function WorksClient({ user, initialWorks }: WorksClientProps) {
  const [works, setWorks] = useState(initialWorks ?? []);
  const [filter, setFilter] = useState<Filter>('pending');
  const [editing, setEditing] = useState<Work | null>(null);
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);
  const router = useRouter();
  const toast = useToast();
  const savingIds = useRef(new Set<number>());
  const closeEdit = useCallback(() => setEditing(null), []);

  const loadWorks = useCallback(async () => {
    try {
      setWorks(await api<Work[]>('/api/work'));
      setError('');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }, []);

  useEffect(() => {
    if (initialWorks) return;
    let active = true;
    api<Work[]>('/api/work')
      .then((data) => {
        if (active) setWorks(data);
      })
      .catch((err: unknown) => {
        if (active) setError(getErrorMessage(err));
      });
    return () => {
      active = false;
    };
  }, [initialWorks]);

  const daysLeftInWeek = DAYS.length - 1 - DAYS.indexOf(todayName());

  const visible = useMemo(
    () =>
      works
        .filter((w) => matches(filter, w, daysLeftInWeek))
        // เรียงตามวันส่ง ไม่มีวันส่งอยู่ท้าย
        .sort((a, b) => (a.work_date_end ?? '9999').localeCompare(b.work_date_end ?? '9999')),
    [works, filter, daysLeftInWeek],
  );

  const tabs = (Object.keys(FILTER_LABELS) as Filter[]).map((value) => ({
    value,
    label: FILTER_LABELS[value],
    count: works.filter((w) => matches(value, w, daysLeftInWeek)).length,
  }));

  const afterChange = () => {
    setRefreshKey((key) => key + 1);
    router.refresh();
  };

  const setStatus = (workId: number, status: boolean) =>
    setWorks((prev) => prev.map((w) => (w.work_id === workId ? { ...w, work_status: status } : w)));

  // Optimistic update: เปลี่ยนหน้าจอก่อน แล้วย้อนกลับถ้าบันทึกไม่สำเร็จ
  const saveStatus = async (workId: number, sent: boolean) => {
    if (savingIds.current.has(workId)) return;
    savingIds.current.add(workId);
    setError('');
    animateUpdate(() => setStatus(workId, sent));
    try {
      await api(`/api/work/${workId}`, { method: 'PATCH', body: { work_status: sent } });
      afterChange();
      toast(sent ? 'บันทึกว่าส่งแล้ว' : 'ยกเลิกการส่งแล้ว', () => saveStatus(workId, !sent));
    } catch (err) {
      animateUpdate(() => setStatus(workId, !sent));
      setError(getErrorMessage(err));
    } finally {
      savingIds.current.delete(workId);
    }
  };

  return (
    <div className="min-h-dvh">
      <AppHeader user={user}>
        <NotificationCenter onWorkUpdated={loadWorks} refreshKey={refreshKey} />
      </AppHeader>

      <main className="mx-auto max-w-4xl pt-4 pr-[max(1rem,env(safe-area-inset-right))] pb-28 pl-[max(1rem,env(safe-area-inset-left))] desk:px-6 desk:pb-12">
        <Link
          href="/dashboard"
          className="-ml-1 inline-flex min-h-11 items-center gap-1 rounded-md pr-2 text-sky transition-colors hover:text-white"
        >
          <Icon name="back" /> กลับตารางเรียน
        </Link>
        <h1 className="mt-2 text-2xl font-bold desk:text-3xl">งานทั้งหมด</h1>
        <p className="mt-1 text-mist">งานทุกวิชาเรียงตามวันส่ง</p>

        <div className="mt-5 mb-5">
          <Tabs name="all-works" label="กรองงาน" items={tabs} value={filter} onChange={setFilter} />
        </div>

        <FormError className="mb-4">{error}</FormError>

        {visible.length === 0 ? (
          <p className="py-8 text-mist">{works.length === 0 ? 'ยังไม่มีงาน เข้าไปที่วิชาในตารางเพื่อจดงานแรก' : EMPTY_TEXT[filter]}</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {visible.map((work) => (
              <WorkCard
                key={work.work_id}
                work={work}
                showSubject
                onToggle={() => saveStatus(work.work_id, !work.work_status)}
                onEdit={() => setEditing(work)}
              />
            ))}
          </ul>
        )}
      </main>

      {editing && (
        <WorkFormModal
          subjectId={editing.subject_id}
          work={editing}
          onClose={closeEdit}
          onSaved={(saved) => {
            setWorks((prev) => prev.map((w) => (w.work_id === saved.work_id ? saved : w)));
            toast('บันทึกการแก้ไขแล้ว');
            afterChange();
          }}
        />
      )}
    </div>
  );
}
