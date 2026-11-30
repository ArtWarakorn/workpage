import type { ReactNode } from 'react';
import BrandMark from './ui/BrandMark';

interface AuthShellProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

// ตารางเรียนย่อส่วน: [แถววัน, ช่องเริ่ม, จำนวนช่อง]
const BLOCKS = [
  [1, 2, 3],
  [2, 5, 4],
  [3, 1, 2],
  [3, 6, 3],
  [4, 4, 3],
  [5, 2, 4],
] as const;

export default function AuthShell({ title, subtitle, children }: AuthShellProps) {
  return (
    <div className="grid min-h-dvh desk:grid-cols-[minmax(26rem,2fr)_3fr]">
      <main className="flex flex-col justify-center px-5 py-10 sm:px-12">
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

      <div aria-hidden="true" className="hidden border-l border-line bg-panel p-12 desk:grid">
        <div className="relative grid grid-cols-8 grid-rows-5 gap-y-5">
          <div className="absolute inset-0 grid grid-cols-8">
            {Array.from({ length: 8 }, (_, i) => (
              <span key={i} className="border-l border-line" />
            ))}
          </div>
          {BLOCKS.map(([row, start, span]) => (
            <span
              key={`${row}-${start}`}
              className={`relative rounded-lg ${row === 3 ? 'bg-white' : 'bg-sky'}`}
              style={{ gridRow: row, gridColumn: `${start} / span ${span}` }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
