'use client';

import { useState, type FormEvent } from 'react';
import Button from '@/components/ui/Button';
import { FormError, SelectField, TextAreaField, TextField } from '@/components/ui/Field';
import Modal from '@/components/ui/Modal';
import { api } from '@/lib/api';
import { getErrorMessage } from '@/lib/errors';

interface AddWorkModalProps {
  userId: string;
  subjectId: string;
  onClose: () => void;
  onSaved: () => void;
}

export default function AddWorkModal({ userId, subjectId, onClose, onSaved }: AddWorkModalProps) {
  const [form, setForm] = useState({ title: '', dateEnd: '', detail: '', done: false });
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
          users_id: userId,
          work_title: form.title,
          work_date_end: form.dateEnd || null,
          work_detail: form.detail || null,
          work_status: form.done,
        },
      });
      onSaved();
    } catch (err) {
      setError(getErrorMessage(err));
      setIsSaving(false);
    }
  };

  return (
    <Modal title="เพิ่มงาน" onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <TextField
          label="หัวข้อ"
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
          value={form.detail}
          onChange={(e) => setForm({ ...form, detail: e.target.value })}
        />
        <SelectField
          label="สถานะ"
          value={String(form.done)}
          onChange={(e) => setForm({ ...form, done: e.target.value === 'true' })}
        >
          <option value="false">ยังไม่เสร็จ</option>
          <option value="true">เสร็จแล้ว</option>
        </SelectField>
        <FormError>{error}</FormError>
        <div className="mt-2 flex justify-end gap-2">
          <Button variant="quiet" onClick={onClose} disabled={isSaving}>
            ยกเลิก
          </Button>
          <Button type="submit" pending={isSaving && 'กำลังบันทึก...'}>
            บันทึกงาน
          </Button>
        </div>
      </form>
    </Modal>
  );
}
