'use client';

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import Icon from './Icon';

const VISIBLE_MS = 6000;

interface Toast {
  id: number;
  message: string;
  undo?: () => void;
  failed: boolean;
}

type ShowToast = (message: string, undo?: () => void, failed?: boolean) => void;

const ToastContext = createContext<ShowToast>(() => {});

export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);

  const show = useCallback<ShowToast>((message, undo, failed = false) => {
    setToast((prev) => ({ id: (prev?.id ?? 0) + 1, message, undo, failed }));
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <ToastContext value={show}>
      {children}
      <div
        role="status"
        className="pointer-events-none fixed inset-x-4 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-50 flex justify-center desk:bottom-8"
        style={{ viewTransitionName: 'toast' }}
      >
        {toast && (
          <div
            key={toast.id}
            className="pointer-events-auto flex min-h-12 animate-toast items-center gap-3 rounded-lg bg-white py-1 pr-2 pl-4 font-medium text-invert"
          >
            <Icon name={toast.failed ? 'x' : 'check'} />
            <span className="pr-2">{toast.message}</span>
            {toast.undo && (
              <button
                type="button"
                className="min-h-10 rounded-md px-3 font-bold text-invert underline underline-offset-4 outline-invert hover:bg-sky hover:text-ink"
                onClick={() => {
                  toast.undo?.();
                  setToast(null);
                }}
              >
                เลิกทำ
              </button>
            )}
          </div>
        )}
      </div>
    </ToastContext>
  );
}
