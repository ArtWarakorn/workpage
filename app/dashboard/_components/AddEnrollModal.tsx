'use client';

import { useRef, useState, type FormEvent } from 'react';
import Button from '@/components/ui/Button';
import { FormError, SelectField } from '@/components/ui/Field';
import Modal, { type ModalHandle } from '@/components/ui/Modal';
import { api } from '@/lib/api';
import { getErrorMessage } from '@/lib/errors';
import { toSqlTime, validateSchedule } from '@/lib/time';
import type { Enrollment, Subject } from '@/types/models';
import ScheduleFields, { DEFAULT_SCHEDULE } from './ScheduleFields';

interface AddEnrollModalProps {
  subjects: Subject[];
  enrollments: Enrollment[];
  onClose: () => void;
  onSaved: () => void;
}

export default function AddEnrollModal({ subjects, enrollments, onClose, onSaved }: AddEnrollModalProps) {
  const modal = useRef<ModalHandle>(null);
  const [subjectId, setSubjectId] = useState('');
  const [schedule, setSchedule] = useState(DEFAULT_SCHEDULE);
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // แสดงเฉพาะวิชาที่ยังไม่อยู่ในตาราง จึงเลือกซ้ำไม่ได้ตั้งแต่แรก
  const enrolledIds = new Set(enrollments.map((e) => e.subject_id));
  const available = subjects.filter((s) => !enrolledIds.has(s.subject_id));
  const selected = available.find((s) => s.subject_id === subjectId);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const problem = validateSchedule(enrollments, schedule);
    if (problem) {
      setError(problem);
      return;
    }

    setError('');
    setIsSaving(true);
    try {
      await api('/api/enroll', {
        method: 'POST',
        body: {
          subject_id: subjectId,
          enroll_day: schedule.day,
          start_time: toSqlTime(schedule.startTime),
          end_time: toSqlTime(schedule.endTime),
        },
      });
      modal.current?.close();
      onSaved();
    } catch (err) {
      setError(getErrorMessage(err));
      setIsSaving(false);
    }
  };

  return (
    <Modal ref={modal} title="เพิ่มวิชา" onClose={onClose} busy={isSaving}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <div>
          <SelectField label="วิชา" value={subjectId} onChange={(e) => setSubjectId(e.target.value)} required autoFocus>
            <option value="">เลือกวิชา</option>
            {available.map((s) => (
              <option key={s.subject_id} value={s.subject_id}>
                {s.subject_id} {s.subject_name}
              </option>
            ))}
          </SelectField>
          {selected?.subject_detail && <p className="mt-1.5 text-sm text-mist">{selected.subject_detail}</p>}
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <ScheduleFields value={schedule} onChange={setSchedule} />
        </div>
        <FormError>{error}</FormError>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:justify-end">
          <Button variant="quiet" onClick={() => modal.current?.close()} disabled={isSaving}>
            ยกเลิก
          </Button>
          <Button type="submit" pending={isSaving && 'กำลังเพิ่ม...'}>
            เพิ่มวิชา
          </Button>
        </div>
      </form>
    </Modal>
  );
}
