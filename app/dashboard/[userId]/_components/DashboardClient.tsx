'use client';

import { useEffect, useState } from 'react';
import AppHeader, { iconButtonClass } from '@/components/AppHeader';
import NotificationCenter from '@/components/notifications/NotificationCenter';
import Button from '@/components/ui/Button';
import { FormError } from '@/components/ui/Field';
import { api } from '@/lib/api';
import { getErrorMessage } from '@/lib/errors';
import type { Enrollment, PublicUser, Subject } from '@/types/models';
import EditEnrollModal from './EditEnrollModal';
import EnrollForm from './EnrollForm';
import ScheduleList from './ScheduleList';
import Sidebar from './Sidebar';
import Timetable from './Timetable';

interface DashboardClientProps {
  userId: string;
  encryptedUserId: string;
  /** null = ดึงจาก server ไม่สำเร็จ ให้ client ลองใหม่ */
  initialUser: PublicUser | null;
  initialEnrollments: Enrollment[] | null;
  initialSubjects: Subject[] | null;
}

export default function DashboardClient({
  userId,
  encryptedUserId,
  initialUser,
  initialEnrollments,
  initialSubjects,
}: DashboardClientProps) {
  const [user, setUser] = useState(initialUser);
  const [enrollments, setEnrollments] = useState(initialEnrollments ?? []);
  const [subjects, setSubjects] = useState(initialSubjects ?? []);
  const [editing, setEditing] = useState<Enrollment | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [isClearing, setIsClearing] = useState(false);
  const [error, setError] = useState('');

  const loadEnrollments = async () => {
    try {
      setEnrollments(await api<Enrollment[]>(`/api/enroll?userId=${userId}`));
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
    if (!initialUser) load(`/api/users/${userId}`, setUser);
    if (!initialEnrollments) load(`/api/enroll?userId=${userId}`, setEnrollments);
    if (!initialSubjects) load('/api/subject', setSubjects);
    return () => {
      active = false;
    };
  }, [userId, initialUser, initialEnrollments, initialSubjects]);

  const handleClearTimetable = async () => {
    if (!confirm(`ลบวิชาในตารางเรียนทั้งหมด ${enrollments.length} วิชา?`)) return;
    setError('');
    setIsClearing(true);
    try {
      await api(`/api/enroll?userId=${userId}`, { method: 'DELETE' });
      setEnrollments([]);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsClearing(false);
    }
  };

  const detailHref = (subjectId: string) => `/dashboard/${encryptedUserId}/detail/${encodeURIComponent(subjectId)}`;
  const scheduleProps = { enrollments, detailHref, onEdit: setEditing };

  return (
    <div className="flex min-h-dvh flex-col">
      <AppHeader
        title="ตารางเรียน"
        subtitle={user?.users_name ?? 'กำลังโหลด...'}
        leading={
          <button
            type="button"
            className={`${iconButtonClass} desk:hidden`}
            onClick={() => setMenuOpen(true)}
            aria-label="เปิดเมนู"
            aria-expanded={menuOpen}
          >
            <svg className="size-5" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
        }
      >
        <NotificationCenter userId={userId} encryptedUserId={encryptedUserId} subjects={subjects} />
      </AppHeader>

      <div className="flex flex-1">
        <Sidebar user={user} open={menuOpen} onClose={() => setMenuOpen(false)} />

        <main className="min-w-0 flex-1">
          <div className="border-b border-line px-4 py-4 desk:hidden">
            <Button
              variant={formOpen ? 'secondary' : 'primary'}
              className="w-full"
              onClick={() => setFormOpen((open) => !open)}
              aria-expanded={formOpen}
            >
              {formOpen ? 'ซ่อนฟอร์มเพิ่มวิชา' : 'เพิ่มวิชาในตาราง'}
            </Button>
          </div>

          <EnrollForm
            userId={userId}
            subjects={subjects}
            enrollments={enrollments}
            className={formOpen ? '' : 'hidden desk:block'}
            onSaved={() => {
              setFormOpen(false);
              void loadEnrollments();
            }}
          />

          <section className="px-4 py-5 desk:px-6" aria-label="ตารางเรียนของฉัน">
            <FormError className="mb-4">{error}</FormError>
            <Timetable {...scheduleProps} />
            <ScheduleList {...scheduleProps} />
            {enrollments.length > 0 && (
              <Button
                variant="danger"
                className="mt-6 -ml-4"
                onClick={handleClearTimetable}
                pending={isClearing && 'กำลังลบ...'}
              >
                ลบตารางทั้งหมด
              </Button>
            )}
          </section>
        </main>
      </div>

      {editing && (
        <EditEnrollModal
          userId={userId}
          enrollment={editing}
          enrollments={enrollments}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            void loadEnrollments();
          }}
        />
      )}
    </div>
  );
}
