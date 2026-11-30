import type { ReactNode } from 'react';
import BrandMark from './ui/BrandMark';

interface AppHeaderProps {
  title: string;
  subtitle: string;
  /** ปุ่มด้านซ้าย เช่น เมนู หรือ กลับ */
  leading?: ReactNode;
  children: ReactNode;
}

export default function AppHeader({ title, subtitle, leading, children }: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-30 flex flex-wrap items-center gap-x-3 border-b border-line bg-black px-4 pt-[env(safe-area-inset-top)] desk:px-6">
      <div className="flex min-h-16 min-w-0 flex-1 items-center gap-3">
        {leading}
        <BrandMark />
        <div className="min-w-0">
          <h1 className="truncate leading-tight font-bold">{title}</h1>
          <p className="truncate text-sm text-mist">{subtitle}</p>
        </div>
      </div>
      {children}
    </header>
  );
}

export const iconButtonClass =
  'grid size-11 shrink-0 place-items-center rounded-lg border border-edge text-white transition-colors hover:border-white';
