'use client';

import { useRef, useState, type FormEvent } from 'react';
import Button from '@/components/ui/Button';
import { FormError, SelectField, TextAreaField, TextField } from '@/components/ui/Field';
import Modal, { type ModalHandle } from '@/components/ui/Modal';
import { api } from '@/lib/api';
import { getErrorMessage } from '@/lib/errors';

interface AddWorkModalProps {
  subjectId: string;
  onClose: () => void;
  onSaved: () => void;
}

export default function AddWorkModal({ subjectId, onClose, onSaved }: AddWorkModalProps) {
  const [form, setForm] = useState({ title: '', dateEnd: '', detail: '', done: false });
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
      await api('/api/work', {
        method: 'POST',
        body: {
          subject_id: subjectId,
          work_title: form.title,
          work_date_end: form.dateEnd || null,
          work_detail: form.detail || null,
          work_status: form.done,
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
    <Modal ref={modal} title="เพิ่มงาน" onClose={onClose} busy={isSaving}>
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
        <SelectField
          label="สถานะ"
          value={String(form.done)}
          onChange={(e) => setForm({ ...form, done: e.target.value === 'true' })}
        >
          <option value="false">ยังไม่ส่ง</option>
          <option value="true">ส่งแล้ว</option>
        </SelectField>
        <FormError>{error}</FormError>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:flex sm:justify-end">
          <Button variant="quiet" onClick={() => modal.current?.close()} disabled={isSaving}>
            ยกเลิก
          </Button>
          <Button type="submit" pending={isSaving && 'กำลังเพิ่ม...'}>
            เพิ่มงาน
          </Button>
        </div>
      </form>
    </Modal>
  );
}
