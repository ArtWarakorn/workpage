'use client';

import { useRef, useState, type FormEvent } from 'react';
import Button from '@/components/ui/Button';
import { FormError, PasswordField } from '@/components/ui/Field';
import Modal, { type ModalHandle } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { api } from '@/lib/api';
import { getErrorMessage } from '@/lib/errors';
import { getPushState, resumePush, syncPush } from '@/lib/pushClient';

async function checkPushOnThisDevice(): Promise<boolean | null> {
  try {
    return (await getPushState()) === 'on' && (await resumePush());
  } catch {
    return null;
  }
}

async function keepPushOnThisDevice(wasPushOn: boolean | null): Promise<boolean> {
  if (wasPushOn === null) return false;
  try {
    if (wasPushOn) await syncPush();
    return true;
  } catch {
    return false;
  }
}

export default function ChangePasswordModal({ onClose }: { onClose: () => void }) {
  const [form, setForm] = useState({ current: '', next: '', confirm: '' });
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const modal = useRef<ModalHandle>(null);
  const toast = useToast();

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (form.next !== form.confirm) {
      setError('รหัสผ่านใหม่ทั้งสองช่องไม่ตรงกัน');
      return;
    }

    setError('');
    setIsSaving(true);
    try {
      const wasPushOn = await checkPushOnThisDevice();
      await api('/api/me/password', {
        method: 'POST',
        body: { current_password: form.current, new_password: form.next },
      });
      const isPushKept = await keepPushOnThisDevice(wasPushOn);
      modal.current?.close();
      toast(
        isPushKept
          ? 'เปลี่ยนรหัสผ่านแล้ว อุปกรณ์อื่นถูกออกจากระบบ'
          : 'เปลี่ยนรหัสผ่านแล้ว แต่การแจ้งเตือนบนเครื่องนี้หยุดทำงาน เปิดหรือรีเฟรชหน้าตั้งค่าบัญชีเพื่อใช้งานต่อ',
      );
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal ref={modal} title="เปลี่ยนรหัสผ่าน" onClose={onClose} busy={isSaving}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <PasswordField
          label="รหัสผ่านปัจจุบัน"
          autoComplete="current-password"
          required
          value={form.current}
          onChange={(e) => setForm({ ...form, current: e.target.value })}
        />
        <PasswordField
          label="รหัสผ่านใหม่ (อย่างน้อย 8 ตัวอักษร)"
          autoComplete="new-password"
          minLength={8}
          required
          value={form.next}
          onChange={(e) => setForm({ ...form, next: e.target.value })}
        />
        <PasswordField
          label="ยืนยันรหัสผ่านใหม่"
          autoComplete="new-password"
          minLength={8}
          required
          value={form.confirm}
          onChange={(e) => setForm({ ...form, confirm: e.target.value })}
        />
        <FormError>{error}</FormError>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:flex sm:justify-end">
          <Button variant="quiet" onClick={() => modal.current?.close()} disabled={isSaving}>
            ยกเลิก
          </Button>
          <Button type="submit" pending={isSaving && 'กำลังบันทึก...'}>
            เปลี่ยนรหัสผ่าน
          </Button>
        </div>
      </form>
    </Modal>
  );
}
