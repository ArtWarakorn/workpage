import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { getVapidPublicKey } from '@/lib/push';
import { requirePageUser } from '@/lib/session';
import { THEME_COOKIE, toTheme } from '@/lib/theme';
import SettingsClient from './_components/SettingsClient';

export const metadata: Metadata = { title: 'ตั้งค่าบัญชี' };

export default async function SettingsPage() {
  const user = await requirePageUser();
  const theme = toTheme((await cookies()).get(THEME_COOKIE)?.value);
  return <SettingsClient user={user} initialTheme={theme} vapidPublicKey={getVapidPublicKey()} />;
}
