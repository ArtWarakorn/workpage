'use client';

import { useCallback, useRef, useState, type ReactNode } from 'react';
import { useInstallTarget } from '@/lib/installApp';
import { copyText } from '@/lib/scheduleText';
import Button, { type ButtonVariant } from './ui/Button';
import Icon from './ui/Icon';
import Modal, { type ModalHandle } from './ui/Modal';

const STEPS: { key: string; text: ReactNode }[] = [
  {
    key: 'share',
    text: (
      <>
        แตะปุ่มแชร์ <Icon name="share" className="inline size-5 align-text-bottom text-sky" /> ของ browser
        <span className="block text-sm text-mist">
          Safari อยู่แถบล่าง ถ้าไม่เห็นให้แตะ ••• ก่อน ส่วน Chrome อยู่ขวาบนข้างช่องที่อยู่เว็บ
        </span>
      </>
    ),
  },
  {
    key: 'add',
    text: (
      <>
        เลือก <strong>เพิ่มไปยังหน้าจอโฮม</strong>
        <span className="block text-sm text-mist">
          Add to Home Screen ถ้าไม่เห็นให้เลื่อนลงหรือแตะดูเพิ่มเติม
        </span>
      </>
    ),
  },
  {
    key: 'confirm',
    text: (
      <>
        แตะ <strong>เพิ่ม</strong> แล้วเปิด Work Page จากไอคอนบนหน้าจอโฮม
        <span className="block text-sm text-mist">
          ถ้ามีสวิตช์ Open as Web App ให้เปิดไว้ ครั้งแรกอาจต้องเข้าสู่ระบบใหม่
        </span>
      </>
    ),
  },
];

function OpenInSafari() {
  const linkRef = useRef<HTMLTextAreaElement>(null);
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  // แสดงหลังผู้ใช้กดปุ่มเท่านั้น จึงมี window เสมอ
  const url = window.location.origin;

  const handleCopy = async () => {
    setStatus((await copyText(url, linkRef.current)) ? 'copied' : 'failed');
  };

  return (
    <div className="mb-5 rounded-lg border border-line bg-sunken p-4">
      <p className="font-semibold">เปิดใน Safari ก่อน</p>
      <p className="mt-1 mb-3 text-sm text-mist">
        ตอนนี้เปิดเว็บอยู่ในแอปอื่น เช่น LINE ซึ่งติดตั้งไม่ได้ คัดลอกลิงก์ไปวางใน Safari แล้วทำตามขั้นตอนด้านล่าง
      </p>
      <textarea
        ref={linkRef}
        readOnly
        rows={1}
        value={url}
        aria-label="ลิงก์ของเว็บ"
        className="mb-2 w-full resize-none rounded-lg border border-edge bg-base p-2.5 font-sans text-base text-white focus:border-blue focus:outline-blue"
      />
      <Button variant="secondary" onClick={handleCopy}>
        <Icon name={status === 'copied' ? 'check' : 'copy'} /> {status === 'copied' ? 'คัดลอกแล้ว' : 'คัดลอกลิงก์'}
      </Button>
      {status === 'failed' && (
        <p role="alert" className="mt-2 text-sm text-unsent">
          คัดลอกอัตโนมัติไม่ได้ กดค้างที่ลิงก์แล้วเลือกคัดลอกเอง
        </p>
      )}
    </div>
  );
}

/** iOS ไม่มีคำสั่งให้เว็บเรียกหน้าต่างติดตั้ง จึงบอกขั้นตอนแทน แสดงเฉพาะ iPhone/iPad ที่ยังไม่ได้เปิดจากหน้าจอโฮม */
export default function InstallIosButton({ variant = 'secondary' }: { variant?: ButtonVariant }) {
  const target = useInstallTarget();
  const modal = useRef<ModalHandle>(null);
  const [isOpen, setIsOpen] = useState(false);
  const closed = useCallback(() => setIsOpen(false), []);

  if (target === 'none') return null;

  return (
    <>
      <Button variant={variant} onClick={() => setIsOpen(true)}>
        <Icon name="download" /> ติดตั้งแอปบน iPhone
      </Button>
      {isOpen && (
        <Modal ref={modal} title="ติดตั้ง Work Page บน iPhone" onClose={closed}>
          {target === 'ios-in-app' && <OpenInSafari />}
          <ol className="flex flex-col gap-4">
            {STEPS.map(({ key, text }, i) => (
              <li key={key} className="flex gap-3">
                <span
                  aria-hidden="true"
                  className="grid size-8 shrink-0 place-items-center rounded-full bg-blue font-bold text-ink"
                >
                  {i + 1}
                </span>
                <div className="min-w-0 pt-0.5">{text}</div>
              </li>
            ))}
          </ol>
          <div className="mt-5 flex justify-end">
            <Button variant="quiet" onClick={() => modal.current?.close()}>
              ปิด
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}
