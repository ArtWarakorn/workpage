'use client';

import { useRef, useState, type FormEvent } from 'react';
import Button from '@/components/ui/Button';
import { FormError } from '@/components/ui/Field';
import Modal, { type ModalHandle } from '@/components/ui/Modal';
import { api } from '@/lib/api';
import { getErrorMessage } from '@/lib/errors';
import { shortTime, toSqlTime, validateSchedule } from '@/lib/time';
import type { Enrollment } from '@/types/models';
import ScheduleFields, { DEFAULT_SCHEDULE, type Schedule } from './ScheduleFields';

interface EditEnrollModalProps {
  enrollment: Enrollment;
  enrollments: Enrollment[];
  onClose: () => void;
  onSaved: () => void;
}

export default function EditEnrollModal({ enrollment, enrollments, onClose, onSaved }: EditEnrollModalProps) {
  const [schedule, setSchedule] = useState<Schedule>({
    day: enrollment.enroll_day ?? DEFAULT_SCHEDULE.day,
    startTime: shortTime(enrollment.start_time),
    endTime: shortTime(enrollment.end_time),
  });
  const modal = useRef<ModalHandle>(null);
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const problem = validateSchedule(enrollments, schedule, enrollment.subject_id);
    if (problem) {
      setError(problem);
      return;
    }

    setError('');
    setIsSaving(true);
    try {
      await api('/api/enroll', {
        method: 'PATCH',
        body: {
          subject_id: enrollment.subject_id,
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
    <Modal ref={modal} title="แก้ไขวันและเวลาเรียน" onClose={onClose} busy={isSaving}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <p className="text-mist">
          <span className="font-semibold text-sky">{enrollment.subject_id}</span> {enrollment.subject?.subject_name}
        </p>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <ScheduleFields value={schedule} onChange={setSchedule} />
        </div>
        <FormError>{error}</FormError>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:justify-end">
          <Button variant="quiet" onClick={() => modal.current?.close()} disabled={isSaving}>
            ยกเลิก
          </Button>
          <Button type="submit" pending={isSaving && 'กำลังบันทึก...'}>
            บันทึกเวลา
          </Button>
        </div>
      </form>
    </Modal>
  );
}
