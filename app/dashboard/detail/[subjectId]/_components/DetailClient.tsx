'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import AppHeader from '@/components/AppHeader';
import NotificationCenter from '@/components/notifications/NotificationCenter';
import Button from '@/components/ui/Button';
import ConfirmModal from '@/components/ui/ConfirmModal';
import { FormError } from '@/components/ui/Field';
import Icon from '@/components/ui/Icon';
import Spinner from '@/components/ui/Spinner';
import Tabs from '@/components/ui/Tabs';
import { useToast } from '@/components/ui/Toast';
import WorkCard from '@/components/work/WorkCard';
import WorkFormModal from '@/components/work/WorkFormModal';
import { api } from '@/lib/api';
import { getErrorMessage } from '@/lib/errors';
import { animateUpdate } from '@/lib/motion';
import type { PublicUser, Subject, Work } from '@/types/models';

type Filter = 'all' | 'pending' | 'done';

const EMPTY_TEXT: Record<Filter, string> = {
  all: 'ยังไม่มีงานในวิชานี้ กดเพิ่มงานเพื่อจดงานแรก',
  pending: 'ส่งครบทุกงานแล้ว',
  done: 'ยังไม่มีงานที่ส่งแล้ว',
};

interface DetailClientProps {
  user: PublicUser;
  subjectId: string;
  /** null = ดึงจาก server ไม่สำเร็จ ให้ client ลองใหม่ */
  initialSubject: Subject | null;
  initialWorks: Work[] | null;
}

export default function DetailClient({
  user,
  subjectId,
  initialSubject,
  initialWorks,
}: DetailClientProps) {
  const [subject, setSubject] = useState(initialSubject);
  const [works, setWorks] = useState(initialWorks ?? []);
  const [loading, setLoading] = useState(!initialSubject || !initialWorks);
  const [modal, setModal] = useState<{ type: 'add' } | { type: 'delete' } | { type: 'edit'; work: Work } | null>(null);
  const [filter, setFilter] = useState<Filter>('all');
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  const router = useRouter();
  const savingIds = useRef(new Set<number>());
  const toast = useToast();
  const closeModal = useCallback(() => setModal(null), []);

  const worksPath = `/api/work?subjectId=${encodeURIComponent(subjectId)}`;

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
      setError('');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }, [worksPath]);

  const afterChange = () => {
    setRefreshKey((key) => key + 1);
    // ล้าง cache ของ router ไม่งั้นกดย้อนกลับแล้วจะเห็นข้อมูลก่อนแก้
    router.refresh();
  };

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
  const saveStatus = async (workId: number, sent: boolean) => {
    // กดรัวๆ อาจถึง server สลับลำดับ แล้วสถานะที่บันทึกไม่ตรงกับหน้าจอ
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

  const doneCount = works.filter((w) => w.work_status).length;
  const pendingCount = works.length - doneCount;

  const handleDeleteDone = async () => {
    await api(`/api/work/done?subjectId=${encodeURIComponent(subjectId)}`, { method: 'DELETE' });
    setWorks((prev) => prev.filter((w) => !w.work_status));
    setError('');
    afterChange();
    toast('ลบงานที่ส่งแล้วเรียบร้อย');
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
    { value: 'pending', label: 'ยังไม่ส่ง', count: pendingCount },
    { value: 'done', label: 'ส่งแล้ว', count: doneCount },
  ];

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

        <div className="mt-2 flex items-end justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-2xl font-bold break-words desk:text-3xl">{subject?.subject_name ?? subjectId}</h1>
            <p className="mt-1 text-mist">
              {subjectId} {subject?.subject_detail}
            </p>
          </div>
          <Button className="shrink-0 max-desk:hidden" onClick={() => setModal({ type: 'add' })}>
            <Icon name="plus" /> เพิ่มงาน
          </Button>
        </div>

        {works.length > 0 && (
          <div className="mt-6">
            <p className="mb-2 text-sm text-mist tabular-nums">
              ส่งแล้ว {doneCount} จาก {works.length} งาน
            </p>
            <div className="h-2 overflow-hidden rounded-full bg-raised" aria-hidden="true">
              <div
                className="h-full origin-left rounded-full bg-sent transition-transform duration-500 ease-out"
                style={{ transform: `scaleX(${doneCount / works.length})` }}
              />
            </div>
          </div>
        )}

        <div className="mt-5 mb-5">
          <Tabs name="work" label="กรองงาน" items={filters} value={filter} onChange={setFilter} />
        </div>

        <FormError className="mb-4">{error}</FormError>

        {visibleWorks.length === 0 ? (
          <p className="py-8 text-mist">{EMPTY_TEXT[works.length === 0 ? 'all' : filter]}</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {visibleWorks.map((work) => (
              <WorkCard
                key={work.work_id}
                work={work}
                onToggle={() => saveStatus(work.work_id, !work.work_status)}
                onEdit={() => setModal({ type: 'edit', work })}
              />
            ))}
          </ul>
        )}

        {doneCount > 0 && (
          <Button variant="danger" className="mt-6 -ml-4" onClick={() => setModal({ type: 'delete' })}>
            ลบงานที่ส่งแล้ว ({doneCount})
          </Button>
        )}
      </main>

      <div
        className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-sunken px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] desk:hidden short:pt-1.5 short:pb-1.5"
        style={{ viewTransitionName: 'bottom-bar' }}
      >
        <Button className="w-full" onClick={() => setModal({ type: 'add' })}>
          <Icon name="plus" /> เพิ่มงาน
        </Button>
      </div>

      {modal?.type === 'add' && (
        <WorkFormModal
          subjectId={subjectId}
          onClose={closeModal}
          onSaved={() => {
            toast('เพิ่มงานแล้ว');
            void loadWorks();
            afterChange();
          }}
        />
      )}
      {modal?.type === 'edit' && (
        <WorkFormModal
          subjectId={subjectId}
          work={modal.work}
          onClose={closeModal}
          onSaved={(saved) => {
            setWorks((prev) => prev.map((w) => (w.work_id === saved.work_id ? saved : w)));
            toast('บันทึกการแก้ไขแล้ว');
            afterChange();
          }}
        />
      )}
      {modal?.type === 'delete' && (
        <ConfirmModal
          title="ลบงานที่ส่งแล้ว?"
          message={`งานที่ส่งแล้ว ${doneCount} รายการในวิชานี้จะถูกลบและกู้คืนไม่ได้`}
          action="ลบงานที่ส่งแล้ว"
          onConfirm={handleDeleteDone}
          onClose={closeModal}
        />
      )}
    </div>
  );
}
