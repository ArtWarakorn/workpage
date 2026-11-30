import Link from 'next/link';
import type { ReactNode } from 'react';
import { EXTERNAL_LINKS } from '@/lib/links';
import type { PublicUser } from '@/types/models';
import UserMenu from './UserMenu';
import BrandMark from './ui/BrandMark';

interface AppHeaderProps {
  user: PublicUser;
  /** กระดิ่งแจ้งเตือน */
  children?: ReactNode;
}

const linkClass =
  'relative flex min-h-11 items-center text-mist transition-colors after:absolute after:inset-x-0 after:bottom-1 after:h-0.5 after:origin-left after:scale-x-0 after:bg-blue after:transition-transform after:duration-200 hover:text-white hover:after:scale-x-100';

/** แถบเมนูเดียวกันทุกหน้า จอแคบจะย้ายลิงก์เข้าเมนูผู้ใช้ */
export default function AppHeader({ user, children }: AppHeaderProps) {
  return (
    <header
      className="sticky top-0 z-30 border-b border-line bg-sunken pt-[env(safe-area-inset-top)]"
      style={{ viewTransitionName: 'header' }}
    >
      <div className="flex min-h-16 items-center gap-3 pr-[max(1rem,env(safe-area-inset-right))] pl-[max(1rem,env(safe-area-inset-left))] desk:gap-8 desk:px-6 short:min-h-13">
        <Link href="/dashboard" className="flex min-h-11 items-center gap-3 rounded-md">
          <BrandMark />
          <span className="font-bold whitespace-nowrap">ตารางเรียน</span>
        </Link>
        <nav className="hidden gap-6 desk:flex" aria-label="ลิงก์ที่ใช้บ่อย">
          {EXTERNAL_LINKS.map(({ href, label }) => (
            <a key={href} href={href} target="_blank" rel="noopener noreferrer" className={linkClass}>
              {label}
            </a>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          {children}
          <UserMenu user={user} />
        </div>
      </div>
    </header>
  );
}
