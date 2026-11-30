'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useState } from 'react';
import Button from '@/components/ui/Button';
import ConfirmModal from '@/components/ui/ConfirmModal';
import Icon from '@/components/ui/Icon';
import { useToast } from '@/components/ui/Toast';
import { api } from '@/lib/api';
import type { Subject } from '@/types/models';
import SubjectModal from './SubjectModal';

type OpenModal = { type: 'add' } | { type: 'edit' | 'delete'; subject: Subject };

export default function SubjectList({ subjects }: { subjects: Subject[] }) {
  const router = useRouter();
  const toast = useToast();
  const [modal, setModal] = useState<OpenModal | null>(null);
  const closeModal = useCallback(() => setModal(null), []);

  const done = (message: string) => {
    toast(message);
    router.refresh();
  };

  return (
    <>
      <div className="mb-5 flex items-center justify-between gap-4">
        <p className="text-mist tabular-nums">{subjects.length} วิชา</p>
        <Button onClick={() => setModal({ type: 'add' })}>
          <Icon name="plus" /> เพิ่มรายวิชา
        </Button>
      </div>

      <ul className="divide-y divide-line border-y border-line">
        {subjects.map((subject) => (
          <li
            key={subject.subject_id}
            className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6"
          >
            <div className="min-w-0">
              <p className="font-semibold text-sky">{subject.subject_id}</p>
              <p className="break-words">{subject.subject_name}</p>
              {subject.subject_detail && <p className="text-sm break-words text-mist">{subject.subject_detail}</p>}
            </div>
            <div className="flex shrink-0 gap-2 max-sm:-ml-4">
              <Button
                variant="quiet"
                aria-label={`แก้ไข ${subject.subject_id}`}
                onClick={() => setModal({ type: 'edit', subject })}
              >
                แก้ไข
              </Button>
              <Button
                variant="danger"
                aria-label={`ลบ ${subject.subject_id}`}
                onClick={() => setModal({ type: 'delete', subject })}
              >
                ลบ
              </Button>
            </div>
          </li>
        ))}
      </ul>

      {modal?.type === 'add' && <SubjectModal onClose={closeModal} onSaved={() => done('เพิ่มรายวิชาแล้ว')} />}
      {modal?.type === 'edit' && (
        <SubjectModal subject={modal.subject} onClose={closeModal} onSaved={() => done('บันทึกรายวิชาแล้ว')} />
      )}
      {modal?.type === 'delete' && (
        <ConfirmModal
          title={`ลบ ${modal.subject.subject_id}?`}
          message="ลบได้เฉพาะวิชาที่ไม่มีนักศึกษาใช้ในตารางหรือมีงานอยู่"
          action="ลบรายวิชา"
          onConfirm={async () => {
            await api(`/api/admin/subjects/${encodeURIComponent(modal.subject.subject_id)}`, { method: 'DELETE' });
            done('ลบรายวิชาแล้ว');
          }}
          onClose={closeModal}
        />
      )}
    </>
  );
}
