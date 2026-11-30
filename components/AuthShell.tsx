import Link from 'next/link';
import type { ReactNode } from 'react';
import CreatorFooter from './CreatorFooter';
import BrandMark from './ui/BrandMark';

interface AuthShellProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

export default function AuthShell({ title, subtitle, children }: AuthShellProps) {
  return (
    <div className="flex min-h-dvh animate-page flex-col">
      <main className="flex flex-1 flex-col justify-center px-5 py-10 short:py-5">
        <div className="mx-auto w-full max-w-sm">
          <Link href="/" className="mb-10 inline-flex min-h-11 items-center gap-3 rounded-md" aria-label="Work Page หน้าแรก">
            <BrandMark />
            <span className="font-semibold">Work Page</span>
          </Link>
          <h1 className="text-4xl font-bold tracking-tight">{title}</h1>
          <p className="mt-2 mb-8 text-mist">{subtitle}</p>
          {children}
        </div>
      </main>
      <CreatorFooter />
    </div>
  );
}
