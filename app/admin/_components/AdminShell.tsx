import Link from 'next/link';
import type { ReactNode } from 'react';
import AppHeader from '@/components/AppHeader';
import type { PublicUser } from '@/types/models';

const SECTIONS = [
  { href: '/admin', label: 'ผู้ใช้' },
  { href: '/admin/subjects', label: 'รายวิชา' },
  { href: '/admin/logs', label: 'บันทึกเหตุการณ์' },
] as const;

interface AdminShellProps {
  user: PublicUser;
  current: (typeof SECTIONS)[number]['href'];
  children: ReactNode;
}

export default function AdminShell({ user, current, children }: AdminShellProps) {
  return (
    <div className="min-h-dvh">
      <AppHeader user={user} />
      <main className="mx-auto max-w-5xl pt-6 pr-[max(1rem,env(safe-area-inset-right))] pb-16 pl-[max(1rem,env(safe-area-inset-left))] desk:px-6">
        <h1 className="text-2xl font-bold desk:text-3xl">จัดการระบบ</h1>
        <nav
          aria-label="ส่วนของการจัดการระบบ"
          className="mt-4 mb-6 flex gap-x-5 overflow-x-auto overflow-y-hidden border-b border-line [scrollbar-width:none]"
        >
          {SECTIONS.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              aria-current={href === current ? 'page' : undefined}
              className="flex min-h-11 min-w-11 shrink-0 items-center justify-center border-b-2 border-transparent whitespace-nowrap text-mist transition-colors hover:text-white aria-[current=page]:border-blue aria-[current=page]:font-semibold aria-[current=page]:text-white"
            >
              {label}
            </Link>
          ))}
        </nav>
        {children}
      </main>
    </div>
  );
}
