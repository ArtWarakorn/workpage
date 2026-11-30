'use client';

import { useRouter } from 'next/navigation';
import { startTransition } from 'react';
import Button from '@/components/ui/Button';

// ไม่แสดงรายละเอียดของ error ให้ผู้ใช้เห็น
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const router = useRouter();
  // reset อย่างเดียวไม่ดึงข้อมูลจาก server ใหม่
  const retry = () =>
    startTransition(() => {
      router.refresh();
      reset();
    });

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 px-5 text-center">
      <h1 className="text-2xl font-bold">โหลดหน้านี้ไม่สำเร็จ</h1>
      <p className="text-mist">ระบบขัดข้องชั่วคราว{error.digest && ` (รหัส ${error.digest})`}</p>
      <Button onClick={retry}>ลองใหม่</Button>
    </main>
  );
}
