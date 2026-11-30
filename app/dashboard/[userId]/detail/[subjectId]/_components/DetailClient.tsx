'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import AppHeader, { iconButtonClass } from '@/components/AppHeader';
import NotificationCenter from '@/components/notifications/NotificationCenter';
import Button from '@/components/ui/Button';
import { FormError } from '@/components/ui/Field';
import Spinner from '@/components/ui/Spinner';
import { api } from '@/lib/api';
import { getErrorMessage } from '@/lib/errors';
import type { Subject, Work } from '@/types/models';
import AddWorkModal from './AddWorkModal';
import WorkCard from './WorkCard';

type Filter = 'all' | 'pending' | 'done';

const EMPTY_TEXT: Record<Filter, string> = {
  all: 'ยังไม่มีงานในวิชานี้ กดเพิ่มงานเพื่อเริ่มต้น',
  pending: 'ไม่มีงานค้างแล้ว',
  done: 'ยังไม่มีงานที่เสร็จแล้ว',
};

interface DetailClientProps {
  userId: string;
  encryptedUserId: string;
  subjectId: string;
  /** null = ดึงจาก server ไม่สำเร็จ ให้ client ลองใหม่ */
  initialSubject: Subject | null;
  initialWorks: Work[] | null;
}

export default function DetailClient({
  userId,
  encryptedUserId,
  subjectId,
  initialSubject,
  initialWorks,
}: DetailClientProps) {
  const [subject, setSubject] = useState(initialSubject);
  const [works, setWorks] = useState(initialWorks ?? []);
  const [loading, setLoading] = useState(!initialSubject || !initialWorks);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeletingDone, setIsDeletingDone] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  const worksPath = `/api/work?subjectId=${encodeURIComponent(subjectId)}&userId=${userId}`;

  // งานที่ยังไม่เสร็จขึ้นก่อน แล้วเรียงตามกำหนดส่งใกล้สุด (ไม่มีกำหนดอยู่ท้าย)
  const visibleWorks = useMemo(
    () =>
      works
        .filter((w) => filter === 'all' || Boolean(w.work_status) === (filter === 'done'))
        .sort((a, b) => {
          const byStatus = Number(Boolean(a.work_status)) - Number(Boolean(b.work_status));
          if (byStatus !== 0) return byStatus;
          return (a.work_date_end ?? '9999').localeCompare(b.work_date_end ?? '9999');
        }),
    [works, filter],
  );

  const loadWorks = useCallback(async () => {
    try {
      setWorks(await api<Work[]>(worksPath));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }, [worksPath]);

  const refreshNotifications = () => setRefreshKey((key) => key + 1);

  useEffect(() => {
    if (initialSubject && initialWorks) return;

    let active = true;
    Promise.all([api<Subject>(`/api/subject/${encodeURIComponent(subjectId)}`), api<Work[]>(worksPath)])
      .then(([subjectData, worksData]) => {
        if (!active) return;
        setSubject(subjectData);
        setWorks(worksData);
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
  }, [initialSubject, initialWorks, subjectId, worksPath]);

  const setStatus = (workId: number, status: boolean) =>
    setWorks((prev) => prev.map((w) => (w.work_id === workId ? { ...w, work_status: status } : w)));

  // Optimistic update: เปลี่ยนหน้าจอก่อน แล้วย้อนกลับถ้าบันทึกไม่สำเร็จ
  const handleToggleStatus = async (work: Work) => {
    const status = !work.work_status;
    setError('');
    setStatus(work.work_id, status);
    try {
      await api(`/api/work/${work.work_id}`, { method: 'PATCH', body: { work_status: status } });
      refreshNotifications();
    } catch (err) {
      setStatus(work.work_id, !status);
      setError(getErrorMessage(err));
    }
  };

  const doneCount = works.filter((w) => w.work_status).length;
  const pendingCount = works.length - doneCount;

  const handleDeleteDone = async () => {
    if (!confirm(`ลบงานที่เสร็จแล้วทั้งหมด ${doneCount} รายการ?`)) return;
    setError('');
    setIsDeletingDone(true);
    try {
      await api(`/api/work/done?subjectId=${encodeURIComponent(subjectId)}&userId=${userId}`, { method: 'DELETE' });
      await loadWorks();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsDeletingDone(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center gap-3 text-sky" role="status">
        <Spinner className="size-6" /> กำลังโหลดข้อมูล...
      </div>
    );
  }

  const filters: { value: Filter; label: string; count: number }[] = [
    { value: 'all', label: 'ทั้งหมด', count: works.length },
    { value: 'pending', label: 'ยังไม่เสร็จ', count: pendingCount },
    { value: 'done', label: 'เสร็จแล้ว', count: doneCount },
  ];

  return (
    <div className="min-h-dvh">
      <AppHeader
        title={subject?.subject_id ?? subjectId}
        subtitle={subject?.subject_name ?? 'รายละเอียดวิชา'}
        leading={
          <Link href={`/dashboard/${encryptedUserId}`} className={iconButtonClass} aria-label="กลับตารางเรียน">
            <svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="m14 6-6 6 6 6" />
            </svg>
          </Link>
        }
      >
        <NotificationCenter
          userId={userId}
          encryptedUserId={encryptedUserId}
          onWorkUpdated={loadWorks}
          refreshKey={refreshKey}
        />
      </AppHeader>

      <main className="mx-auto max-w-4xl px-4 pt-8 pb-28 desk:px-6 desk:pb-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-2xl font-bold break-words desk:text-3xl">{subject?.subject_name ?? subjectId}</h2>
            {subject?.subject_detail && <p className="mt-1 text-mist">{subject.subject_detail}</p>}
          </div>
          <Button className="hidden desk:inline-flex" onClick={() => setIsModalOpen(true)}>
            เพิ่มงาน
          </Button>
        </div>

        <div className="mt-6 flex flex-wrap gap-x-6 border-b border-line">
          {filters.map(({ value, label, count }) => (
            <button
              key={value}
              type="button"
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
              className="-mb-px min-h-11 border-b-2 border-transparent text-mist tabular-nums transition-colors hover:text-white aria-pressed:border-sky aria-pressed:font-semibold aria-pressed:text-white"
            >
              {label} {count}
            </button>
          ))}
        </div>

        <FormError className="mt-4">{error}</FormError>

        {visibleWorks.length === 0 ? (
          <p className="py-10 text-mist">{EMPTY_TEXT[works.length === 0 ? 'all' : filter]}</p>
        ) : (
          <ul className="divide-y divide-line">
            {visibleWorks.map((work) => (
              <WorkCard key={work.work_id} work={work} onToggle={() => handleToggleStatus(work)} />
            ))}
          </ul>
        )}

        {doneCount > 0 && (
          <Button
            variant="danger"
            className="mt-6 -ml-4"
            onClick={handleDeleteDone}
            pending={isDeletingDone && 'กำลังลบ...'}
          >
            ลบงานที่เสร็จแล้ว ({doneCount})
          </Button>
        )}
      </main>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-black px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] desk:hidden">
        <Button className="w-full" onClick={() => setIsModalOpen(true)}>
          เพิ่มงาน
        </Button>
      </div>

      {isModalOpen && (
        <AddWorkModal
          userId={userId}
          subjectId={subjectId}
          onClose={() => setIsModalOpen(false)}
          onSaved={() => {
            setIsModalOpen(false);
            void loadWorks();
            refreshNotifications();
          }}
        />
      )}
    </div>
  );
}
