import { redirect } from 'next/navigation';

// หน้า dashboard จะส่งคนที่ยังไม่ login ไปหน้า login เอง
export default function Page() {
  redirect('/dashboard');
}
