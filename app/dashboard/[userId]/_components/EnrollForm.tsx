'use client';

import { useState, type FormEvent } from 'react';
import Button from '@/components/ui/Button';
import { FormError, SelectField } from '@/components/ui/Field';
import { api } from '@/lib/api';
import { getErrorMessage } from '@/lib/errors';
import { toSqlTime, validateSchedule } from '@/lib/time';
import type { Enrollment, Subject } from '@/types/models';
import ScheduleFields, { DEFAULT_SCHEDULE } from './ScheduleFields';

interface EnrollFormProps {
  userId: string;
  subjects: Subject[];
  enrollments: Enrollment[];
  className?: string;
  onSaved: () => void;
}

export default function EnrollForm({ userId, subjects, enrollments, className = '', onSaved }: EnrollFormProps) {
  const [subjectId, setSubjectId] = useState('');
  const [schedule, setSchedule] = useState(DEFAULT_SCHEDULE);
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const selected = subjects.find((s) => s.subject_id === subjectId);

  const handleClear = () => {
    setSubjectId('');
    setSchedule(DEFAULT_SCHEDULE);
    setError('');
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (enrollments.some((item) => item.subject_id === subjectId)) {
      setError('มีวิชานี้ในตารางแล้ว');
      return;
    }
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
          userId,
          subject_id: subjectId,
          enroll_day: schedule.day,
          start_time: toSqlTime(schedule.startTime),
          end_time: toSqlTime(schedule.endTime),
        },
      });
      handleClear();
      onSaved();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className={`border-b border-line px-4 py-5 desk:px-6 ${className}`}>
      <div className="grid grid-cols-2 items-end gap-4 desk:grid-cols-[minmax(0,2fr)_repeat(3,minmax(8.5rem,1fr))] xl:grid-cols-[minmax(0,2fr)_repeat(3,minmax(8.5rem,1fr))_auto]">
        <SelectField
          label="วิชา"
          className="col-span-2 desk:col-span-1"
          value={subjectId}
          onChange={(e) => setSubjectId(e.target.value)}
          required
        >
          <option value="">เลือกวิชา</option>
          {subjects.map((s) => (
            <option key={s.subject_id} value={s.subject_id}>
              {s.subject_id} {s.subject_name}
            </option>
          ))}
        </SelectField>
        <ScheduleFields value={schedule} onChange={setSchedule} />
        <div className="col-span-2 flex gap-2 desk:col-span-4 xl:col-span-1">
          <Button type="submit" className="flex-1 desk:flex-none" pending={isSaving && 'กำลังบันทึก...'}>
            บันทึกวิชา
          </Button>
          <Button variant="quiet" onClick={handleClear}>
            ล้างฟอร์ม
          </Button>
        </div>
      </div>
      {selected?.subject_detail && <p className="mt-3 text-sm text-mist">{selected.subject_detail}</p>}
      <FormError className="mt-3">{error}</FormError>
    </form>
  );
}
