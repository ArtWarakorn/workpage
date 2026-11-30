import Link from 'next/link';
import { buttonClass } from '@/components/ui/Button';

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 px-5 text-center">
      <h1 className="text-2xl font-bold">ไม่พบหน้านี้</h1>
      <Link href="/dashboard" className={buttonClass()}>
        ไปที่ตารางเรียน
      </Link>
    </main>
  );
}
