'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import AppHeader from '@/components/AppHeader';
import NotificationCenter from '@/components/notifications/NotificationCenter';
import Button, { buttonClass } from '@/components/ui/Button';
import ConfirmModal from '@/components/ui/ConfirmModal';
import { FormError } from '@/components/ui/Field';
import Icon from '@/components/ui/Icon';
import { useToast } from '@/components/ui/Toast';
import { api } from '@/lib/api';
import { getErrorMessage } from '@/lib/errors';
import type { Enrollment, PublicUser, Subject } from '@/types/models';
import AddEnrollModal from './AddEnrollModal';
import EditEnrollModal from './EditEnrollModal';
import ScheduleList from './ScheduleList';
import ShareScheduleModal from './ShareScheduleModal';
import Timetable from './Timetable';
import TodayCard from './TodayCard';

interface DashboardClientProps {
  user: PublicUser;
  /** null = ดึงจาก server ไม่สำเร็จ ให้ client ลองใหม่ */
  initialEnrollments: Enrollment[] | null;
  initialSubjects: Subject[] | null;
}

type OpenModal = { type: 'add' } | { type: 'clear' } | { type: 'share' } | { type: 'edit'; enrollment: Enrollment };

export default function DashboardClient({ user, initialEnrollments, initialSubjects }: DashboardClientProps) {
  const [enrollments, setEnrollments] = useState(initialEnrollments ?? []);
  const [subjects, setSubjects] = useState(initialSubjects ?? []);
  const [modal, setModal] = useState<OpenModal | null>(null);
  const [error, setError] = useState('');
  const router = useRouter();
  const toast = useToast();
  const closeModal = useCallback(() => setModal(null), []);

  const loadEnrollments = async () => {
    try {
      setEnrollments(await api<Enrollment[]>('/api/enroll'));
      setError('');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  // สำรอง: โหลดฝั่ง client เฉพาะส่วนที่ server ดึงไม่สำเร็จ
  useEffect(() => {
    let active = true;
    function load<T>(path: string, apply: (data: T) => void) {
      api<T>(path)
        .then((data) => {
          if (active) apply(data);
        })
        .catch((err: unknown) => {
          if (active) setError(getErrorMessage(err));
        });
    }
    if (!initialEnrollments) load('/api/enroll', setEnrollments);
    if (!initialSubjects) load('/api/subject', setSubjects);
    return () => {
      active = false;
    };
  }, [initialEnrollments, initialSubjects]);

  const handleSaved = (message: string) => {
    toast(message);
    void loadEnrollments();
    // ล้าง cache ของ router ไม่งั้นกดย้อนกลับแล้วจะเห็นข้อมูลก่อนแก้
    router.refresh();
  };

  const handleClear = async () => {
    await api('/api/enroll', { method: 'DELETE' });
    setEnrollments([]);
    router.refresh();
    toast('ลบตารางเรียนทั้งหมดแล้ว');
  };

  const scheduleProps = {
    enrollments,
    detailHref: (subjectId: string) => `/dashboard/detail/${encodeURIComponent(subjectId)}`,
    onEdit: (enrollment: Enrollment) => setModal({ type: 'edit', enrollment }),
  };

  return (
    <div className="min-h-dvh">
      <AppHeader user={user}>
        <NotificationCenter subjects={subjects} />
      </AppHeader>

      <main className="pt-6 pr-[max(1rem,env(safe-area-inset-right))] pb-28 pl-[max(1rem,env(safe-area-inset-left))] desk:px-6 desk:pb-12">
        <div className="mb-6 flex items-center justify-between gap-4">
          <h1 className="text-2xl font-bold desk:text-3xl">ตารางเรียนของฉัน</h1>
          <div className="flex gap-2 max-desk:hidden">
            <Link href="/dashboard/works" className={buttonClass('secondary')}>
              งานทั้งหมด
            </Link>
            {enrollments.length > 0 && (
              <Button variant="secondary" onClick={() => setModal({ type: 'share' })}>
                <Icon name="share" /> แชร์ตาราง
              </Button>
            )}
            <Button onClick={() => setModal({ type: 'add' })}>
              <Icon name="plus" /> เพิ่มวิชา
            </Button>
          </div>
        </div>

        <FormError className="mb-4">{error}</FormError>

        {enrollments.length === 0 ? (
          <div className="max-w-prose py-8">
            <p className="text-xl font-semibold">ยังไม่มีวิชาในตาราง</p>
            <p className="mt-1 mb-5 text-mist">เพิ่มวิชาแรก แล้วกดที่วิชานั้นเพื่อจดงานที่ต้องส่ง</p>
            <Button onClick={() => setModal({ type: 'add' })}>
              <Icon name="plus" /> เพิ่มวิชาแรก
            </Button>
          </div>
        ) : (
          <>
            <TodayCard enrollments={enrollments} detailHref={scheduleProps.detailHref} />
            <Timetable {...scheduleProps} />
            <ScheduleList {...scheduleProps} />
            <Button variant="danger" className="mt-6 -ml-4" onClick={() => setModal({ type: 'clear' })}>
              ลบตารางทั้งหมด
            </Button>
          </>
        )}
      </main>

      {enrollments.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-sunken px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] desk:hidden short:pt-1.5 short:pb-1.5">
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setModal({ type: 'share' })}>
              <Icon name="share" /> แชร์
            </Button>
            <Button className="flex-1" onClick={() => setModal({ type: 'add' })}>
              <Icon name="plus" /> เพิ่มวิชา
            </Button>
          </div>
        </div>
      )}

      {modal?.type === 'share' && (
        <ShareScheduleModal enrollments={enrollments} userName={user.users_name} onClose={closeModal} />
      )}

      {modal?.type === 'add' && (
        <AddEnrollModal
          subjects={subjects}
          enrollments={enrollments}
          onClose={closeModal}
          onSaved={() => handleSaved('เพิ่มวิชาแล้ว')}
        />
      )}
      {modal?.type === 'edit' && (
        <EditEnrollModal
          enrollment={modal.enrollment}
          enrollments={enrollments}
          onClose={closeModal}
          onSaved={() => handleSaved('บันทึกเวลาเรียนแล้ว')}
        />
      )}
      {modal?.type === 'clear' && (
        <ConfirmModal
          title="ลบตารางเรียนทั้งหมด?"
          message={`วิชาในตาราง ${enrollments.length} วิชาจะถูกลบและกู้คืนไม่ได้ งานที่จดไว้ในแต่ละวิชาจะยังอยู่`}
          action="ลบตารางทั้งหมด"
          onConfirm={handleClear}
          onClose={closeModal}
        />
      )}
    </div>
  );
}
