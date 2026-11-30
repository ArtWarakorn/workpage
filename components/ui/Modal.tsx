'use client';

import { useCallback, useId, useImperativeHandle, useLayoutEffect, useRef, type ReactNode, type Ref } from 'react';

const EXIT_MS = 220;

export interface ModalHandle {
  close: () => void;
}

interface ModalProps {
  title: string;
  /** เรียกหลังแอนิเมชันปิดจบ */
  onClose: () => void;
  ref?: Ref<ModalHandle>;
  children: ReactNode;
}

/** <dialog> ของ browser จัดการ focus trap และปุ่ม Esc ให้ */
export default function Modal({ title, onClose, ref, children }: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  const exitTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const close = useCallback(() => dialogRef.current?.close(), []);

  useImperativeHandle(ref, () => ({ close }), [close]);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => {
      clearTimeout(exitTimer.current);
      dialog?.close();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      // ฟัง close แทน cancel เพราะ browser ปิดเองได้โดยไม่ส่ง cancel เช่น กด Esc ซ้ำหรือปุ่มย้อนกลับบน Android
      onClose={(e) => {
        if (e.target !== e.currentTarget || e.currentTarget.open) return;
        clearTimeout(exitTimer.current);
        exitTimer.current = setTimeout(onClose, EXIT_MS);
      }}
      // mousedown: ลากเลือกข้อความออกนอกกรอบแล้วปล่อย จะไม่ปิด modal
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg overflow-auto rounded-2xl border border-line bg-base text-white backdrop:bg-ink/80"
    >
      <div className="p-5 sm:p-7">
        <h2 id={titleId} className="mb-5 text-xl font-bold">
          {title}
        </h2>
        {children}
      </div>
    </dialog>
  );
}
