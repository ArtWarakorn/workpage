import type { ReactNode } from 'react';
import { ToastProvider } from '@/components/ui/Toast';

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return <ToastProvider>{children}</ToastProvider>;
}
