'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';

interface ModalProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

/** <dialog> ของ browser จัดการ focus trap และปุ่ม Esc ให้ */
export default function Modal({ title, onClose, children }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      // mousedown: ลากเลือกข้อความออกนอกกรอบแล้วปล่อย จะไม่ปิด modal
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg animate-pop overflow-auto rounded-2xl border border-line bg-panel text-white backdrop:bg-black/75"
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
