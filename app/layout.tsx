import type { Metadata, Viewport } from 'next';
import { Anuphan } from 'next/font/google';
import { connection } from 'next/server';
import type { ReactNode } from 'react';
import './globals.css';

const anuphan = Anuphan({
  subsets: ['thai', 'latin'],
  variable: '--font-anuphan',
});

export const metadata: Metadata = {
  title: 'ระบบจัดการงาน',
  description: 'Task Management System',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#2d2d2d',
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  // CSP nonce ต้องสร้างใหม่ทุก request จึง prerender ไม่ได้
  await connection();

  return (
    <html lang="th" className={anuphan.variable}>
      <body>{children}</body>
    </html>
  );
}
