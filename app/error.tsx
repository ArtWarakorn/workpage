'use client';

import Button from '@/components/ui/Button';

// ไม่แสดงรายละเอียดของ error ให้ผู้ใช้เห็น
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 px-5 text-center">
      <h1 className="text-2xl font-bold">โหลดหน้านี้ไม่สำเร็จ</h1>
      <p className="text-mist">ระบบขัดข้องชั่วคราว{error.digest && ` (รหัส ${error.digest})`}</p>
      <Button onClick={reset}>ลองใหม่</Button>
    </main>
  );
}
