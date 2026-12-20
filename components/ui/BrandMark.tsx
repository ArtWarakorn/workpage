import Image from 'next/image';

// ชื่อแอปอยู่ข้าง ๆ เสมอ จึงไม่ต้องมี alt ซ้ำ
export default function BrandMark() {
  return <Image src="/icon-192.png" alt="" width={36} height={36} className="size-9 shrink-0" />;
}
