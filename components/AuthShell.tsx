import type { ReactNode } from 'react';
import BrandMark from './ui/BrandMark';
import Icon from './ui/Icon';

interface AuthShellProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

const contactClass = 'inline-flex min-h-11 items-center gap-2 text-sky transition-colors hover:text-white';

export default function AuthShell({ title, subtitle, children }: AuthShellProps) {
  return (
    <div className="flex min-h-dvh animate-page flex-col">
      <main className="flex flex-1 flex-col justify-center px-5 py-10 short:py-5">
        <div className="mx-auto w-full max-w-sm">
          <div className="mb-10 flex items-center gap-3">
            <BrandMark />
            <span className="font-semibold">Work Page</span>
          </div>
          <h1 className="text-4xl font-bold tracking-tight">{title}</h1>
          <p className="mt-2 mb-8 text-mist">{subtitle}</p>
          {children}
        </div>
      </main>

      <footer className="border-t border-line bg-sunken px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-sm">
        <div className="mx-auto flex max-w-4xl flex-col items-center gap-x-8 sm:flex-row sm:justify-between">
          <p>
            <span className="text-mist">ผู้สร้าง</span> <span className="font-semibold">Warakorn Junsongnean</span>
          </p>
          <div className="flex flex-col items-center gap-x-6 sm:flex-row">
            <a className={contactClass} href="mailto:junsongneanart@gmail.com">
              <Icon name="mail" className="size-4" />
              <span className="sr-only">Gmail</span> junsongneanart@gmail.com
            </a>
            <a className={contactClass} href="https://x.com/DevYuki5263" target="_blank" rel="noopener noreferrer">
              <Icon name="x" className="size-4" />
              <span className="sr-only">X</span> @DevYuki5263
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
