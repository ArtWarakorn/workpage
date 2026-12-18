'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useState } from 'react';
import Button from '@/components/ui/Button';
import ConfirmModal from '@/components/ui/ConfirmModal';
import { useToast } from '@/components/ui/Toast';
import { api } from '@/lib/api';
import type { PublicUser } from '@/types/models';
import RoleModal from './RoleModal';

interface UserListProps {
  users: PublicUser[];
  adminId: number;
}

type OpenModal = { type: 'role' | 'active' | 'logout'; user: PublicUser };

export default function UserList({ users, adminId }: UserListProps) {
  const router = useRouter();
  const toast = useToast();
  const [modal, setModal] = useState<OpenModal | null>(null);
  const closeModal = useCallback(() => setModal(null), []);

  const done = (message: string) => {
    toast(message);
    router.refresh();
  };

  const patch = (user: PublicUser, body: object) =>
    api(`/api/admin/users/${user.users_id}`, { method: 'PATCH', body });

  return (
    <>
      <ul className="divide-y divide-line border-y border-line">
        {users.map((user) => (
          <li
            key={user.users_id}
            className="flex flex-col gap-3 py-4 desk:flex-row desk:items-center desk:justify-between"
          >
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-2">
                <span className="min-w-0 font-semibold break-words">{user.users_name}</span>
                {user.role === 'admin' && (
                  <span className="rounded bg-white px-2 py-0.5 text-sm font-semibold text-invert">ผู้ดูแลระบบ</span>
                )}
                {!user.is_active && (
                  <span className="rounded bg-unsent px-2 py-0.5 text-sm font-semibold text-ink">ถูกระงับ</span>
                )}
              </p>
              <p className="text-sm text-mist tabular-nums">{user.users_id}</p>
            </div>

            {user.users_id === adminId ? (
              <p className="text-sm text-mist">บัญชีของคุณ</p>
            ) : (
              <div className="flex flex-wrap gap-2 max-desk:-ml-4">
                <Button variant="quiet" onClick={() => setModal({ type: 'role', user })}>
                  {user.role === 'admin' ? 'ถอดสิทธิ์ผู้ดูแล' : 'ให้สิทธิ์ผู้ดูแล'}
                </Button>
                <Button variant="quiet" onClick={() => setModal({ type: 'logout', user })}>
                  บังคับออกจากระบบ
                </Button>
                {/* admin ต้องถอดสิทธิ์ก่อนจึงระงับได้ */}
                {user.role !== 'admin' && (
                  <Button
                    variant={user.is_active ? 'danger' : 'quiet'}
                    onClick={() => setModal({ type: 'active', user })}
                  >
                    {user.is_active ? 'ระงับบัญชี' : 'เลิกระงับ'}
                  </Button>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>

      {modal?.type === 'role' && (
        <RoleModal
          user={modal.user}
          onClose={closeModal}
          onSaved={(role) =>
            done(role === 'admin' ? `ให้สิทธิ์ ${modal.user.users_name} แล้ว` : `ถอดสิทธิ์ ${modal.user.users_name} แล้ว`)
          }
        />
      )}
      {modal?.type === 'active' && (
        <ConfirmModal
          title={modal.user.is_active ? `ระงับบัญชี ${modal.user.users_name}?` : `เลิกระงับ ${modal.user.users_name}?`}
          message={
            modal.user.is_active
              ? 'ผู้ใช้จะถูกออกจากระบบทุกเครื่องและเข้าใช้ไม่ได้จนกว่าจะเลิกระงับ ข้อมูลยังอยู่ครบ'
              : 'ผู้ใช้จะกลับมาเข้าสู่ระบบได้ตามปกติ'
          }
          action={modal.user.is_active ? 'ระงับบัญชี' : 'เลิกระงับ'}
          pendingText="กำลังบันทึก..."
          onConfirm={async () => {
            await patch(modal.user, { action: 'active', is_active: !modal.user.is_active });
            done(modal.user.is_active ? 'ระงับบัญชีแล้ว' : 'เลิกระงับแล้ว');
          }}
          onClose={closeModal}
        />
      )}
      {modal?.type === 'logout' && (
        <ConfirmModal
          title={`บังคับ ${modal.user.users_name} ออกจากระบบ?`}
          message="ทุกเครื่องที่เข้าสู่ระบบไว้จะต้องเข้าสู่ระบบใหม่"
          action="บังคับออกจากระบบ"
          pendingText="กำลังบันทึก..."
          onConfirm={async () => {
            await patch(modal.user, { action: 'logout' });
            done('บังคับออกจากระบบแล้ว');
          }}
          onClose={closeModal}
        />
      )}
    </>
  );
}
