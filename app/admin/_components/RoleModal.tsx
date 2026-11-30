'use client';

import { useRef, useState, type FormEvent } from 'react';
import Button from '@/components/ui/Button';
import { FormError, PasswordField } from '@/components/ui/Field';
import Modal, { type ModalHandle } from '@/components/ui/Modal';
import { api } from '@/lib/api';
import { getErrorMessage } from '@/lib/errors';
import type { PublicUser, Role } from '@/types/models';

interface RoleModalProps {
  user: PublicUser;
  onClose: () => void;
  onSaved: (role: Role) => void;
}

export default function RoleModal({ user, onClose, onSaved }: RoleModalProps) {
  const modal = useRef<ModalHandle>(null);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const role: Role = user.role === 'admin' ? 'user' : 'admin';
  const action = role === 'admin' ? 'ให้สิทธิ์ผู้ดูแล' : 'ถอดสิทธิ์ผู้ดูแล';

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setIsSaving(true);
    try {
      await api(`/api/admin/users/${user.users_id}`, { method: 'PATCH', body: { action: 'role', role, password } });
      modal.current?.close();
      onSaved(role);
    } catch (err) {
      setError(getErrorMessage(err));
      setIsSaving(false);
    }
  };

  return (
    <Modal ref={modal} title={`${action} ${user.users_name}?`} onClose={onClose} busy={isSaving}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <p className="text-mist">
          {role === 'admin'
            ? 'ผู้ใช้จะจัดการบัญชี รายวิชา และดูบันทึกเหตุการณ์ได้ทั้งหมด และต้องเข้าสู่ระบบใหม่'
            : 'ผู้ใช้จะเข้าหน้าจัดการระบบไม่ได้อีก และต้องเข้าสู่ระบบใหม่'}
        </p>
        <PasswordField
          label="ยืนยันด้วยรหัสผ่านของคุณ"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <FormError>{error}</FormError>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:justify-end">
          <Button variant="quiet" onClick={() => modal.current?.close()} disabled={isSaving}>
            ยกเลิก
          </Button>
          <Button type="submit" pending={isSaving && 'กำลังบันทึก...'}>
            {action}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
