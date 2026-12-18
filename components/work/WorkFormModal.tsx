'use client';

import { useRef, useState, type FormEvent } from 'react';
import Button from '@/components/ui/Button';
import { FormError, SelectField, TextAreaField, TextField } from '@/components/ui/Field';
import Modal, { type ModalHandle } from '@/components/ui/Modal';
import { api } from '@/lib/api';
import { getErrorMessage } from '@/lib/errors';
import type { Work } from '@/types/models';

interface WorkFormModalProps {
  subjectId: string;
  /** มีค่า = แก้ไขงานนี้ ไม่มี = เพิ่มงานใหม่ */
  work?: Work;
  onClose: () => void;
  onSaved: (work: Work) => void;
}

export default function WorkFormModal({ subjectId, work, onClose, onSaved }: WorkFormModalProps) {
  const isEdit = work !== undefined;
  const [form, setForm] = useState({
    title: work?.work_title ?? '',
    dateEnd: work?.work_date_end ?? '',
    detail: work?.work_detail ?? '',
    done: false,
  });
  const modal = useRef<ModalHandle>(null);
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setError('กรุณาใส่หัวข้องาน');
      return;
    }

    setError('');
    setIsSaving(true);
    try {
      const fields = {
        work_title: form.title,
        work_date_end: form.dateEnd || null,
        work_detail: form.detail || null,
      };
      const saved = isEdit
        ? await api<Work>(`/api/work/${work.work_id}`, { method: 'PATCH', body: fields })
        : await api<Work>('/api/work', {
            method: 'POST',
            body: { subject_id: subjectId, ...fields, work_status: form.done },
          });
      modal.current?.close();
      onSaved(saved);
    } catch (err) {
      setError(getErrorMessage(err));
      setIsSaving(false);
    }
  };

  return (
    <Modal ref={modal} title={isEdit ? 'แก้ไขงาน' : 'เพิ่มงาน'} onClose={onClose} busy={isSaving}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <TextField
          label="หัวข้อ"
          maxLength={200}
          placeholder="ชื่องานหรือการบ้าน"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          required
          autoFocus
        />
        <TextField
          label="วันที่ส่ง"
          type="date"
          value={form.dateEnd}
          onChange={(e) => setForm({ ...form, dateEnd: e.target.value })}
        />
        <TextAreaField
          label="รายละเอียด (ไม่บังคับ)"
          rows={4}
          maxLength={5000}
          value={form.detail}
          onChange={(e) => setForm({ ...form, detail: e.target.value })}
        />
        {!isEdit && (
          <SelectField
            label="สถานะ"
            value={String(form.done)}
            onChange={(e) => setForm({ ...form, done: e.target.value === 'true' })}
          >
            <option value="false">ยังไม่ส่ง</option>
            <option value="true">ส่งแล้ว</option>
          </SelectField>
        )}
        <FormError>{error}</FormError>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:flex sm:justify-end">
          <Button variant="quiet" onClick={() => modal.current?.close()} disabled={isSaving}>
            ยกเลิก
          </Button>
          <Button type="submit" pending={isSaving && 'กำลังบันทึก...'}>
            {isEdit ? 'บันทึก' : 'เพิ่มงาน'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
