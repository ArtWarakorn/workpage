'use client';

import { useRef, useState, type FormEvent } from 'react';
import Button from '@/components/ui/Button';
import { FormError, TextAreaField, TextField } from '@/components/ui/Field';
import Modal, { type ModalHandle } from '@/components/ui/Modal';
import { api } from '@/lib/api';
import { getErrorMessage } from '@/lib/errors';
import type { Subject } from '@/types/models';

interface SubjectModalProps {
  /** ไม่ส่งมา = เพิ่มใหม่ */
  subject?: Subject;
  onClose: () => void;
  onSaved: () => void;
}

export default function SubjectModal({ subject, onClose, onSaved }: SubjectModalProps) {
  const modal = useRef<ModalHandle>(null);
  const [form, setForm] = useState({
    id: subject?.subject_id ?? '',
    name: subject?.subject_name ?? '',
    detail: subject?.subject_detail ?? '',
  });
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setIsSaving(true);
    const fields = { subject_name: form.name, subject_detail: form.detail || null };
    try {
      if (subject) {
        await api(`/api/admin/subjects/${encodeURIComponent(subject.subject_id)}`, { method: 'PATCH', body: fields });
      } else {
        await api('/api/admin/subjects', { method: 'POST', body: { subject_id: form.id, ...fields } });
      }
      modal.current?.close();
      onSaved();
    } catch (err) {
      setError(getErrorMessage(err));
      setIsSaving(false);
    }
  };

  return (
    <Modal ref={modal} title={subject ? `แก้ไข ${subject.subject_id}` : 'เพิ่มรายวิชา'} onClose={onClose} busy={isSaving}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {!subject && (
          <TextField
            label="รหัสวิชา"
            value={form.id}
            onChange={(e) => setForm({ ...form, id: e.target.value.toUpperCase() })}
            pattern="[A-Za-z0-9_\-]{1,20}"
            title="ตัวอักษรอังกฤษและตัวเลข ไม่เกิน 20 ตัว"
            placeholder="เช่น CSC350"
            maxLength={20}
            autoComplete="off"
            required
            autoFocus
          />
        )}
        <TextField
          label="ชื่อวิชา"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          maxLength={150}
          required
        />
        <TextAreaField
          label="รายละเอียด (ไม่บังคับ)"
          rows={3}
          value={form.detail}
          onChange={(e) => setForm({ ...form, detail: e.target.value })}
          maxLength={500}
        />
        <FormError>{error}</FormError>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:flex sm:justify-end">
          <Button variant="quiet" onClick={() => modal.current?.close()} disabled={isSaving}>
            ยกเลิก
          </Button>
          <Button type="submit" pending={isSaving && 'กำลังบันทึก...'}>
            {subject ? 'บันทึกรายวิชา' : 'เพิ่มรายวิชา'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
