import Spinner from '@/components/ui/Spinner';

export default function Loading() {
  return (
    <div className="flex min-h-dvh items-center justify-center gap-3 text-sky" role="status">
      <Spinner className="size-6" /> กำลังโหลดข้อมูล...
    </div>
  );
}
