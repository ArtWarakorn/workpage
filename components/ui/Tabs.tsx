'use client';

import { animateUpdate } from '@/lib/motion';

interface TabsProps<T extends string> {
  /** ชื่อไม่ซ้ำในหน้า ใช้ให้เส้นใต้เลื่อนไปหาแท็บที่เลือก */
  name: string;
  label: string;
  items: { value: T; label: string; count?: number }[];
  value: T;
  onChange: (value: T) => void;
}

export default function Tabs<T extends string>({ name, label, items, value, onChange }: TabsProps<T>) {
  return (
    <div role="group" aria-label={label} className="flex gap-x-5 overflow-x-auto overflow-y-hidden overscroll-x-contain border-b border-line [scrollbar-width:none]">
      {items.map((item) => (
        <button
          key={item.value}
          type="button"
          aria-pressed={value === item.value}
          onClick={() => animateUpdate(() => onChange(item.value))}
          className="relative min-h-11 shrink-0 whitespace-nowrap text-mist tabular-nums transition-colors hover:text-white aria-pressed:font-semibold aria-pressed:text-white"
        >
          {item.label} {item.count}
          {value === item.value && (
            <span
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-0.5 bg-blue"
              style={{ viewTransitionName: `${name}-indicator` }}
            />
          )}
        </button>
      ))}
    </div>
  );
}
