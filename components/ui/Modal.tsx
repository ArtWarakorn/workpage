'use client';

import { useCallback, useId, useImperativeHandle, useLayoutEffect, useRef, type ReactNode, type Ref } from 'react';
import Icon from './Icon';

const EXIT_MS = 220;

export interface ModalHandle {
  close: () => void;
}

interface ModalProps {
  title: string;
  /** เรียกหลังแอนิเมชันปิดจบ */
  onClose: () => void;
  /** กำลังบันทึก: ผู้ใช้ปิดเองไม่ได้ จะได้เห็นผลถ้าบันทึกไม่สำเร็จ */
  busy?: boolean;
  ref?: Ref<ModalHandle>;
  children: ReactNode;
}

/** <dialog> ของ browser จัดการ focus trap และปุ่ม Esc ให้ */
export default function Modal({ title, onClose, busy = false, ref, children }: ModalProps) {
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
      onCancel={(e) => {
        if (busy) e.preventDefault();
      }}
      // ฟัง close แทน cancel เพราะ browser ปิดเองได้โดยไม่ส่ง cancel เช่น กด Esc ซ้ำหรือปุ่มย้อนกลับบน Android
      onClose={(e) => {
        if (e.target !== e.currentTarget || e.currentTarget.open) return;
        clearTimeout(exitTimer.current);
        exitTimer.current = setTimeout(onClose, EXIT_MS);
      }}
      // mousedown: ลากเลือกข้อความออกนอกกรอบแล้วปล่อย จะไม่ปิด modal
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) close();
      }}
      className="mx-auto mt-auto mb-0 max-h-[92dvh] w-full max-w-full overflow-auto overscroll-contain rounded-t-2xl border-t border-line bg-base text-white backdrop:bg-ink/80 sm:my-auto sm:w-[calc(100%-2rem)] sm:max-w-lg sm:rounded-2xl sm:border"
    >
      <div className="px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:p-7">
        <div className="mb-4 flex items-center justify-between gap-3 sm:mb-5">
          <h2 id={titleId} className="min-w-0 text-xl font-bold break-words">
            {title}
          </h2>
          <button
            type="button"
            className="-mr-3 grid size-11 shrink-0 place-items-center rounded-lg text-mist hover:bg-raised hover:text-white sm:hidden"
            onClick={close}
            disabled={busy}
            aria-label="ปิด"
          >
            <Icon name="x" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
