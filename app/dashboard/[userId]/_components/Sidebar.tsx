'use client';

import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Button from '@/components/ui/Button';
import { api } from '@/lib/api';
import type { PublicUser } from '@/types/models';

const LINKS = [
  { href: 'https://github.com', label: 'GitHub' },
  { href: 'https://drive.google.com/drive/home', label: 'Google Drive' },
  { href: 'https://www.canva.com/', label: 'Canva' },
];

interface SidebarProps {
  user: PublicUser | null;
  open: boolean;
  onClose: () => void;
}

export default function Sidebar({ user, open, onClose }: SidebarProps) {
  const router = useRouter();
  const [logoutFailed, setLogoutFailed] = useState(false);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  const handleLogout = async () => {
    try {
      await api('/api/logout', { method: 'POST' });
      router.push('/login');
    } catch {
      setLogoutFailed(true);
    }
  };

  return (
    <>
      {open && (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-black/75 desk:hidden"
          onClick={onClose}
          aria-label="ปิดเมนู"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-line bg-panel px-5 pt-[max(1.5rem,env(safe-area-inset-top))] pb-5 transition-[translate,visibility] desk:visible desk:static desk:z-auto desk:w-56 desk:shrink-0 desk:translate-x-0 desk:bg-black ${
          open ? '' : 'invisible -translate-x-full'
        }`}
      >
        <div className="flex items-center gap-3">
          <div className="size-12 shrink-0 overflow-hidden rounded-full bg-line">
            {user?.users_profile_url && (
              <Image
                src={user.users_profile_url}
                alt=""
                width={48}
                height={48}
                unoptimized
                className="size-full object-cover"
              />
            )}
          </div>
          <p className="min-w-0 truncate font-semibold">{user?.users_name ?? '...'}</p>
        </div>

        <nav className="mt-8 flex flex-col" aria-label="ลิงก์ที่ใช้บ่อย">
          {LINKS.map(({ href, label }) => (
            <a
              key={href}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-11 items-center text-mist transition-colors hover:text-sky"
            >
              {label}
            </a>
          ))}
        </nav>

        <div className="mt-auto pt-6">
          {logoutFailed && <p className="mb-2 text-sm text-danger">ออกจากระบบไม่สำเร็จ ลองอีกครั้ง</p>}
          <Button variant="secondary" className="w-full" onClick={handleLogout}>
            ออกจากระบบ
          </Button>
        </div>
      </aside>
    </>
  );
}
