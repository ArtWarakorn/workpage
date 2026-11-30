import { flushSync } from 'react-dom';

/** อัปเดต state โดยให้ browser เลื่อนองค์ประกอบจากตำแหน่งเดิมไปตำแหน่งใหม่ */
export function animateUpdate(update: () => void) {
  if (!('startViewTransition' in document) || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    update();
    return;
  }
  const transition = document.startViewTransition(() => flushSync(update));
  // ถูกข้ามได้ตามปกติ เช่น มี transition ใหม่ซ้อน หรือแท็บไม่ได้แสดงอยู่
  transition.ready.catch(() => {});
  transition.finished.catch(() => {});
}
