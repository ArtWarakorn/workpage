import type { Metadata, Viewport } from 'next';
import { Anuphan } from 'next/font/google';
import { cookies } from 'next/headers';
import { connection } from 'next/server';
import type { ReactNode } from 'react';
import { THEME_COLOR, THEME_COOKIE, toTheme } from '@/lib/theme';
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

const getTheme = async () => toTheme((await cookies()).get(THEME_COOKIE)?.value);

export const generateViewport = async (): Promise<Viewport> => ({
  width: 'device-width',
  initialScale: 1,
  // ให้ env(safe-area-inset-*) มีค่าบนจอที่มีรอยบาก
  viewportFit: 'cover',
  // คีย์บอร์ดดันหน้าขึ้น ไม่บังปุ่มบันทึก
  interactiveWidget: 'resizes-content',
  themeColor: THEME_COLOR[await getTheme()],
});

export default async function RootLayout({ children }: { children: ReactNode }) {
  // CSP nonce ต้องสร้างใหม่ทุก request จึง prerender ไม่ได้
  await connection();
  const theme = await getTheme();

  return (
    <html lang="th" className={anuphan.variable} data-theme={theme} data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}
