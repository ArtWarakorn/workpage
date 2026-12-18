'use client';

import { useMemo, useRef, useState } from 'react';
import Button from '@/components/ui/Button';
import Icon from '@/components/ui/Icon';
import Modal, { type ModalHandle } from '@/components/ui/Modal';
import { copyText, scheduleToText } from '@/lib/scheduleText';
import type { Enrollment } from '@/types/models';

interface ShareScheduleModalProps {
  enrollments: Enrollment[];
  userName: string;
  onClose: () => void;
}

export default function ShareScheduleModal({ enrollments, userName, onClose }: ShareScheduleModalProps) {
  const modal = useRef<ModalHandle>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  const text = useMemo(() => scheduleToText(enrollments, userName), [enrollments, userName]);

  const handleCopy = async () => {
    setStatus((await copyText(text, textRef.current)) ? 'copied' : 'failed');
  };

  return (
    <Modal ref={modal} title="แชร์ตารางเรียน" onClose={onClose}>
      <p className="mb-3 text-sm text-mist">คัดลอกแล้ววางในแชทเพื่อส่งให้เพื่อนได้เลย</p>
      <textarea
        ref={textRef}
        readOnly
        value={text}
        rows={Math.min(14, text.split('\n').length + 1)}
        aria-label="ข้อความตารางเรียน"
        onFocus={(e) => e.currentTarget.select()}
        className="w-full resize-none rounded-lg border border-edge bg-sunken p-3 font-sans text-base leading-relaxed text-white focus:border-blue focus:outline-blue"
      />
      {status === 'failed' && (
        <p role="alert" className="mt-2 text-sm text-unsent">
          คัดลอกอัตโนมัติไม่ได้ กดค้างที่ข้อความแล้วเลือกคัดลอกเอง
        </p>
      )}
      <div className="mt-4 grid grid-cols-2 gap-2 sm:flex sm:justify-end">
        <Button variant="quiet" onClick={() => modal.current?.close()}>
          ปิด
        </Button>
        <Button onClick={handleCopy}>
          {status === 'copied' ? (
            <>
              <Icon name="check" /> คัดลอกแล้ว
            </>
          ) : (
            <>
              <Icon name="copy" /> คัดลอก
            </>
          )}
        </Button>
      </div>
    </Modal>
  );
}
