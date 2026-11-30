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
  description: 'ตารางเรียนและงานส่งในที่เดียว',
  appleWebApp: { capable: true, title: 'Work Page', statusBarStyle: 'black' },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  // ให้ env(safe-area-inset-*) มีค่าบนจอที่มีรอยบาก
  viewportFit: 'cover',
  // คีย์บอร์ดดันหน้าขึ้น ไม่บังปุ่มบันทึก
  interactiveWidget: 'resizes-content',
  themeColor: '#232323',
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  // CSP nonce ต้องสร้างใหม่ทุก request จึง prerender ไม่ได้
  await connection();

  return (
    <html lang="th" className={anuphan.variable} data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}
