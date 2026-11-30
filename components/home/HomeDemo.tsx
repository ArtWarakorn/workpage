'use client';

import { useState } from 'react';
import Icon from '@/components/ui/Icon';
import { animateUpdate } from '@/lib/motion';

interface DemoTask {
  id: number;
  title: string;
  due: string;
  sent: boolean;
}

interface DemoClass {
  id: string;
  name: string;
  time: string;
  /** ตำแหน่งบนตาราง 8 ช่อง (ช่องละครึ่งชั่วโมง เริ่ม 09.00) */
  column: string;
  tasks: DemoTask[];
}

const INITIAL: DemoClass[] = [
  {
    id: 'CSC444',
    name: 'Machine Learning',
    time: '09:00-10:30',
    column: '1 / span 3',
    tasks: [
      { id: 1, title: 'แบบฝึกหัด regression', due: 'ส่งวันนี้', sent: false },
      { id: 2, title: 'สรุปบทที่ 1', due: 'กำหนดส่งเมื่อวาน', sent: true },
    ],
  },
  {
    id: 'CSC437',
    name: 'Information System Security',
    time: '11:00-13:00',
    column: '5 / span 4',
    tasks: [
      { id: 3, title: 'รายงาน OWASP Top 10', due: 'เหลือ 2 วัน', sent: false },
      { id: 4, title: 'เตรียมสไลด์นำเสนอ', due: 'เหลือ 5 วัน', sent: false },
    ],
  },
];

const HOURS = ['09.00', '10.00', '11.00', '12.00'];

/** ตัวอย่างย่อของเว็บจริง ข้อมูลอยู่ในหน้านี้เท่านั้น */
export default function HomeDemo() {
  const [classes, setClasses] = useState(INITIAL);
  const [selectedId, setSelectedId] = useState('CSC444');
  const selected = classes.find((c) => c.id === selectedId);

  const toggle = (taskId: number) =>
    animateUpdate(() =>
      setClasses((prev) =>
        prev.map((c) => ({ ...c, tasks: c.tasks.map((t) => (t.id === taskId ? { ...t, sent: !t.sent } : t)) })),
      ),
    );

  return (
    <section aria-label="ตัวอย่างการใช้งาน" className="rounded-2xl border border-line bg-sunken p-4 sm:p-6">
      <p className="mb-4 text-sm text-mist">ตัวอย่าง ลองแตะวิชาและงานได้เลย</p>

      <div className="grid grid-cols-4 text-sm text-mist tabular-nums" aria-hidden="true">
        {HOURS.map((hour) => (
          <span key={hour} className="border-l border-line pb-2 pl-1.5">
            {hour}
          </span>
        ))}
      </div>
      <div
        className="grid grid-cols-8 border-y border-line py-1.5"
        style={{
          backgroundImage: 'linear-gradient(to right, var(--color-line) 1px, transparent 1px)',
          backgroundSize: '25% 100%',
        }}
      >
        {classes.map((c, i) => (
          <button
            key={c.id}
            type="button"
            aria-pressed={c.id === selectedId}
            onClick={() => animateUpdate(() => setSelectedId(c.id))}
            className="min-w-0 animate-unroll rounded-[10px] bg-raised px-2 py-2.5 text-left leading-snug transition-colors duration-200 hover:bg-line aria-pressed:bg-blue aria-pressed:text-ink sm:px-3"
            style={{ gridColumn: c.column, animationDelay: `${i * 160}ms` }}
          >
            <span className="block truncate font-bold">{c.id}</span>
            <span className="block truncate text-sm">{c.name}</span>
            <span className="block truncate text-sm tabular-nums max-sm:hidden">{c.time}</span>
          </button>
        ))}
      </div>

      {selected && (
        <>
          <h2 className="mt-5 mb-3 font-bold">งานของ {selected.id}</h2>
          <ul className="flex flex-col gap-2.5">
            {selected.tasks.map((task) => (
              <li
                key={task.id}
                className={`flex items-center justify-between gap-3 rounded-xl border-2 bg-base py-2 pr-2 pl-4 transition-colors duration-300 ${
                  task.sent ? 'border-sent' : 'border-unsent'
                }`}
                style={{ viewTransitionName: `demo-${task.id}` }}
              >
                <div className="min-w-0">
                  <p className={`flex items-center gap-1.5 text-sm font-semibold ${task.sent ? 'text-sent' : 'text-unsent'}`}>
                    <Icon name={task.sent ? 'check' : 'clock'} className="size-4" />
                    {task.sent ? 'ส่งแล้ว' : 'ยังไม่ส่ง'}
                  </p>
                  <p className="font-semibold break-words">{task.title}</p>
                  <p className="text-sm text-mist">{task.due}</p>
                </div>
                <button
                  type="button"
                  className="min-h-11 shrink-0 rounded-lg px-3 text-sm font-semibold text-sky transition-[background-color,color,scale] hover:bg-raised hover:text-white active:scale-95"
                  onClick={() => toggle(task.id)}
                  aria-label={`${task.sent ? 'ยกเลิกการส่ง' : 'บันทึกว่าส่งแล้ว'}: ${task.title}`}
                >
                  {task.sent ? 'ยกเลิก' : 'ส่งแล้ว'}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
