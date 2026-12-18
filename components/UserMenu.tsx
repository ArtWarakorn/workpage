'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useRef, useState } from 'react';
import { api } from '@/lib/api';
import { EXTERNAL_LINKS } from '@/lib/links';
import { disablePush } from '@/lib/pushClient';
import type { PublicUser } from '@/types/models';
import ChangePasswordModal from './ChangePasswordModal';
import Icon from './ui/Icon';
import { useDismiss } from './useDismiss';

const itemClass =
  'flex min-h-11 w-full items-center rounded-md px-3 text-left text-white transition-colors hover:bg-raised hover:text-sky';

export default function UserMenu({ user }: { user: PublicUser }) {
  const router = useRouter();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [logoutFailed, setLogoutFailed] = useState(false);

  const close = useCallback(() => setIsOpen(false), []);
  const closePassword = useCallback(() => setChangingPassword(false), []);
  useDismiss(wrapperRef, isOpen, close);

  const handleLogout = async () => {
    setLogoutFailed(false);
    try {
      // ปิดแจ้งเตือนก่อนออก ถ้าไม่สำเร็จก็ยังออกจากระบบได้
      await disablePush().catch(() => {});
      await api('/api/logout', { method: 'POST' });
      router.replace('/login');
      router.refresh();
    } catch {
      setLogoutFailed(true);
    }
  };

  return (
    <div ref={wrapperRef} className="relative">
      <button
        type="button"
        className="flex min-h-11 items-center gap-2 rounded-lg px-1.5 transition-colors hover:bg-raised desk:px-2"
        onClick={() => setIsOpen((open) => !open)}
        aria-expanded={isOpen}
        aria-label={`เมนูของ ${user.users_name}`}
      >
        <span className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-full bg-raised font-semibold text-sky">
          {user.users_profile_url ? (
            <Image src={user.users_profile_url} alt="" width={36} height={36} unoptimized className="size-full object-cover" />
          ) : (
            user.users_name.charAt(0).toUpperCase()
          )}
        </span>
        <span className="hidden max-w-40 truncate desk:block">{user.users_name}</span>
        <Icon name="down" className={`size-4 transition-[rotate] duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute top-13 right-0 z-40 w-60 origin-top-right animate-drop rounded-xl border border-line bg-base p-2">
          <p className="truncate px-3 py-2 text-sm text-mist desk:hidden">{user.users_name}</p>
          <nav className="mb-2 border-b border-line pb-2 desk:hidden" aria-label="ลิงก์ที่ใช้บ่อย">
            {EXTERNAL_LINKS.map(({ href, label }) => (
              <a key={href} href={href} target="_blank" rel="noopener noreferrer" className={itemClass}>
                {label}
              </a>
            ))}
          </nav>
          {user.role === 'admin' && (
            <Link href="/admin" className={itemClass} onClick={close}>
              จัดการระบบ
            </Link>
          )}
          <Link href="/dashboard/works" className={itemClass} onClick={close}>
            งานทั้งหมด
          </Link>
          <Link href="/dashboard/settings" className={itemClass} onClick={close}>
            ตั้งค่าบัญชี
          </Link>
          <button
            type="button"
            className={itemClass}
            onClick={() => {
              close();
              setChangingPassword(true);
            }}
          >
            เปลี่ยนรหัสผ่าน
          </button>
          <Link href="/" className={itemClass}>
            เกี่ยวกับเว็บนี้
          </Link>
          <button type="button" className={itemClass} onClick={handleLogout}>
            ออกจากระบบ
          </button>
          {logoutFailed && <p className="px-3 py-2 text-sm text-unsent">ออกจากระบบไม่สำเร็จ ลองอีกครั้ง</p>}
        </div>
      )}

      {changingPassword && <ChangePasswordModal onClose={closePassword} />}
    </div>
  );
}
