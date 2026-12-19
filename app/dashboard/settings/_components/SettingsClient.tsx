'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react';
import AppHeader from '@/components/AppHeader';
import ChangePasswordModal from '@/components/ChangePasswordModal';
import InstallIosButton from '@/components/InstallIosButton';
import Button from '@/components/ui/Button';
import { FormError, PasswordField, TextField } from '@/components/ui/Field';
import Icon from '@/components/ui/Icon';
import { useToast } from '@/components/ui/Toast';
import { api } from '@/lib/api';
import { getErrorMessage } from '@/lib/errors';
import { useInstallTarget } from '@/lib/installApp';
import { MAX_IMAGE_BYTES } from '@/lib/image';
import { checkPush, disablePush, enablePush, getPushState, type PushState } from '@/lib/pushClient';
import { applyTheme, type Theme } from '@/lib/theme';
import type { PublicUser } from '@/types/models';

function Section({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-line bg-base p-4 desk:p-6">
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="mt-1 mb-4 text-sm text-mist">{description}</p>
      {children}
    </section>
  );
}

function AvatarSection({ user }: { user: PublicUser }) {
  const router = useRouter();
  const toast = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [pending, setPending] = useState<'save' | 'remove' | null>(null);
  const [error, setError] = useState('');

  // คืนหน่วยความจำของรูป preview เมื่อเปลี่ยนรูปหรือออกจากหน้า
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const reset = () => {
    setFile(null);
    setPreview(null);
    if (inputRef.current) inputRef.current.value = '';
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0] ?? null;
    setError('');
    // Vercel ปฏิเสธ body ที่เกิน 4.5 MB ก่อนถึง API จึงต้องบอกผู้ใช้ตั้งแต่ตรงนี้
    if (selected && selected.size > MAX_IMAGE_BYTES) {
      setError('รูปต้องมีขนาดไม่เกิน 4 MB');
      reset();
      return;
    }
    setFile(selected);
    setPreview(selected ? URL.createObjectURL(selected) : null);
  };

  const save = async () => {
    if (!file) return;
    setError('');
    setPending('save');
    try {
      const body = new FormData();
      body.set('file', file);
      await api('/api/me/avatar', { method: 'POST', body });
      reset();
      router.refresh();
      toast('เปลี่ยนรูปโปรไฟล์แล้ว');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setPending(null);
    }
  };

  const remove = async () => {
    setError('');
    setPending('remove');
    try {
      await api('/api/me/avatar', { method: 'DELETE' });
      router.refresh();
      toast('ลบรูปโปรไฟล์แล้ว');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setPending(null);
    }
  };

  const shown = preview ?? user.users_profile_url;

  return (
    <Section title="รูปโปรไฟล์" description="รองรับ JPG, PNG, WebP และ GIF ขนาดไม่เกิน 4 MB">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <span className="grid size-24 shrink-0 place-items-center overflow-hidden rounded-full bg-raised text-3xl font-semibold text-sky">
          {shown ? (
            <Image src={shown} alt="รูปโปรไฟล์" width={96} height={96} unoptimized className="size-full object-cover" />
          ) : (
            user.users_name.charAt(0).toUpperCase()
          )}
        </span>
        <div className="flex flex-wrap gap-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="sr-only"
            onChange={handleFileChange}
            disabled={pending !== null}
          />
          {file ? (
            <>
              <Button onClick={save} pending={pending === 'save' && 'กำลังอัปโหลด...'}>
                บันทึกรูปใหม่
              </Button>
              <Button variant="quiet" onClick={reset} disabled={pending !== null}>
                ยกเลิก
              </Button>
            </>
          ) : (
            <>
              <Button variant="secondary" onClick={() => inputRef.current?.click()} disabled={pending !== null}>
                เลือกรูป
              </Button>
              {user.users_profile_url && (
                <Button variant="danger" onClick={remove} pending={pending === 'remove' && 'กำลังลบ...'}>
                  ลบรูป
                </Button>
              )}
            </>
          )}
        </div>
      </div>
      <FormError className="mt-4">{error}</FormError>
    </Section>
  );
}

function UsernameSection({ user }: { user: PublicUser }) {
  const router = useRouter();
  const toast = useToast();
  const [name, setName] = useState(user.users_name);
  const [password, setPassword] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  const unchanged = name.trim() === user.users_name;

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (unchanged) return;
    setError('');
    setIsSaving(true);
    try {
      const result = await api<{ users_name: string }>('/api/me/profile', {
        method: 'PATCH',
        body: { users_name: name, current_password: password },
      });
      setName(result.users_name);
      setPassword('');
      router.refresh();
      toast('เปลี่ยนชื่อผู้ใช้แล้ว ครั้งหน้าให้ใช้ชื่อใหม่เข้าสู่ระบบ');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Section title="ชื่อผู้ใช้" description="ชื่อนี้ใช้ตอนเข้าสู่ระบบ เปลี่ยนแล้วต้องใช้ชื่อใหม่ในการ login ครั้งถัดไป">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <TextField
          label="ชื่อผู้ใช้ใหม่"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          minLength={3}
          maxLength={50}
          required
        />
        {!unchanged && (
          <PasswordField
            label="รหัสผ่านปัจจุบัน (เพื่อยืนยัน)"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        )}
        <FormError>{error}</FormError>
        <div className="flex justify-end">
          <Button type="submit" disabled={unchanged} pending={isSaving && 'กำลังบันทึก...'}>
            บันทึกชื่อผู้ใช้
          </Button>
        </div>
      </form>
    </Section>
  );
}

function InstallSection() {
  if (useInstallTarget() === 'none') return null;
  return (
    <Section title="ติดตั้งแอป" description="เปิดเต็มจอจากไอคอนบนหน้าจอโฮม และรับการแจ้งเตือนบน iPhone ได้ (iOS 16.4 ขึ้นไป)">
      <InstallIosButton />
    </Section>
  );
}

const PUSH_HINT: Record<'unsupported' | 'denied', string> = {
  unsupported:
    'browser นี้ใช้การแจ้งเตือนไม่ได้ ต้องเปิดเว็บผ่าน https บน iPhone/iPad ให้กดแชร์ → เพิ่มไปยังหน้าจอโฮม แล้วเปิดจากไอคอนนั้น (iOS 16.4 ขึ้นไป)',
  denied: 'การแจ้งเตือนของเว็บนี้ถูกปิดไว้ใน browser เปิดได้ที่การตั้งค่าเว็บไซต์ของ browser แล้วกลับมาที่หน้านี้',
};

function NotificationSection({ vapidPublicKey }: { vapidPublicKey: string | null }) {
  const toast = useToast();
  const [state, setState] = useState<PushState>('checking');
  const [pending, setPending] = useState<'enable' | 'disable' | 'test' | null>(null);
  const [error, setError] = useState('');
  const [checkCount, setCheckCount] = useState(0);

  useEffect(() => {
    if (!vapidPublicKey) return;
    let active = true;
    checkPush(vapidPublicKey)
      .then((current) => {
        if (active) setState(current);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setState('unknown');
        setError(getErrorMessage(err));
      });
    return () => {
      active = false;
    };
  }, [vapidPublicKey, checkCount]);

  const recheck = () => {
    setError('');
    setState('checking');
    setCheckCount((count) => count + 1);
  };

  const run = async (action: 'enable' | 'disable' | 'test') => {
    if (!vapidPublicKey) return;
    setError('');
    setPending(action);
    try {
      if (action === 'enable') {
        await enablePush(vapidPublicKey);
        setState('on');
        toast('เปิดการแจ้งเตือนแล้ว');
      } else if (action === 'disable') {
        await disablePush();
        setState('off');
        toast('ปิดการแจ้งเตือนบนเครื่องนี้แล้ว');
      } else {
        await api('/api/push/test', { method: 'POST' });
        toast('ส่งแจ้งเตือนทดสอบแล้ว');
      }
    } catch (err) {
      setError(getErrorMessage(err));
      const current = await getPushState(vapidPublicKey).catch((): PushState => 'unknown');
      setState(action === 'enable' && current === 'on' ? 'off' : current);
    } finally {
      setPending(null);
    }
  };

  return (
    <Section
      title="การแจ้งเตือน"
      description="เตือนงานที่ส่งวันนี้ พรุ่งนี้ และเลยกำหนดไม่เกิน 7 วัน ทุกเช้าช่วง 7-8 โมง แม้ปิดเว็บอยู่ (แสดงแค่จำนวนงาน ไม่แสดงชื่องานบนหน้าจอล็อก)"
    >
      <p className="-mt-2 mb-4 text-sm text-mist">
        จำนวนอาจน้อยกว่าตัวเลขบนกระดิ่ง เพราะกระดิ่งนับงานที่เหลือ 2-3 วันและงานที่เลยกำหนดเกิน 7 วันด้วย
      </p>
      {!vapidPublicKey ? (
        <p className="text-sm text-mist">ผู้ดูแลระบบยังไม่ได้ตั้งค่าการแจ้งเตือน</p>
      ) : state === 'checking' ? (
        <p className="text-sm text-mist">กำลังตรวจสอบ...</p>
      ) : state === 'unsupported' || state === 'denied' ? (
        <p className="text-sm text-mist">{PUSH_HINT[state]}</p>
      ) : state === 'unknown' ? (
        <div className="flex flex-col items-start gap-3">
          <p className="text-sm text-mist">ตรวจสอบไม่ได้ว่าเครื่องนี้เปิดการแจ้งเตือนอยู่หรือไม่ ลองใหม่หรือรีเฟรชหน้านี้</p>
          <Button variant="secondary" onClick={recheck}>
            ลองใหม่
          </Button>
        </div>
      ) : state === 'off' || state === 'rekey' ? (
        <div className="flex flex-col items-start gap-3">
          {state === 'rekey' && (
            <p className="text-sm text-unsent">กุญแจการแจ้งเตือนของระบบเปลี่ยนแล้ว เครื่องนี้จะไม่ได้รับแจ้งเตือนจนกว่าจะกดเปิดอีกครั้ง</p>
          )}
          <Button onClick={() => run('enable')} pending={pending === 'enable' && 'กำลังเปิด...'}>
            <Icon name="bell" /> เปิดการแจ้งเตือนบนเครื่องนี้
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-sent">
            <Icon name="check" className="size-4" /> เปิดอยู่บนเครื่องนี้
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              onClick={() => run('test')}
              disabled={pending !== null}
              pending={pending === 'test' && 'กำลังส่ง...'}
            >
              ส่งแจ้งเตือนทดสอบ
            </Button>
            <Button
              variant="danger"
              onClick={() => run('disable')}
              disabled={pending !== null}
              pending={pending === 'disable' && 'กำลังปิด...'}
            >
              ปิดการแจ้งเตือน
            </Button>
          </div>
        </div>
      )}
      <FormError className="mt-4">{error}</FormError>
    </Section>
  );
}

const THEME_OPTIONS: { value: Theme; label: string }[] = [
  { value: 'dark', label: 'มืด' },
  { value: 'light', label: 'สว่าง' },
];

function ThemeSection({ initialTheme }: { initialTheme: Theme }) {
  const router = useRouter();
  const [theme, setTheme] = useState(initialTheme);

  const choose = (next: Theme) => {
    setTheme(next);
    applyTheme(next);
    // ให้ server อ่าน cookie ใหม่ (สีแถบสถานะบนมือถือ)
    router.refresh();
  };

  return (
    <Section title="ธีม" description="เปลี่ยนสีพื้นหลังของเว็บ จำไว้ในเครื่องนี้">
      <div role="radiogroup" aria-label="ธีม" className="grid grid-cols-2 gap-2 sm:flex">
        {THEME_OPTIONS.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={theme === value}
            onClick={() => choose(value)}
            className="min-h-11 rounded-lg border border-edge px-5 font-semibold text-mist transition-colors hover:border-sky hover:text-sky aria-checked:border-blue aria-checked:bg-blue aria-checked:text-ink"
          >
            {label}
          </button>
        ))}
      </div>
    </Section>
  );
}

interface SettingsClientProps {
  user: PublicUser;
  initialTheme: Theme;
  vapidPublicKey: string | null;
}

export default function SettingsClient({ user, initialTheme, vapidPublicKey }: SettingsClientProps) {
  const [changingPassword, setChangingPassword] = useState(false);
  const closePassword = useCallback(() => setChangingPassword(false), []);

  return (
    <div className="min-h-dvh">
      <AppHeader user={user} />

      <main className="mx-auto max-w-2xl pt-4 pr-[max(1rem,env(safe-area-inset-right))] pb-28 pl-[max(1rem,env(safe-area-inset-left))] desk:px-6 desk:pb-12">
        <Link
          href="/dashboard"
          className="-ml-1 inline-flex min-h-11 items-center gap-1 rounded-md pr-2 text-sky transition-colors hover:text-white"
        >
          <Icon name="back" /> กลับตารางเรียน
        </Link>
        <h1 className="mt-2 mb-6 text-2xl font-bold desk:text-3xl">ตั้งค่าบัญชี</h1>

        <div className="flex flex-col gap-4">
          <AvatarSection user={user} />
          <UsernameSection key={user.users_name} user={user} />
          <ThemeSection initialTheme={initialTheme} />
          <InstallSection />
          <NotificationSection vapidPublicKey={vapidPublicKey} />
          <Section title="รหัสผ่าน" description="เปลี่ยนรหัสผ่านแล้วอุปกรณ์อื่นจะถูกออกจากระบบ">
            <Button variant="secondary" onClick={() => setChangingPassword(true)}>
              เปลี่ยนรหัสผ่าน
            </Button>
          </Section>
        </div>
      </main>

      {changingPassword && <ChangePasswordModal onClose={closePassword} />}
    </div>
  );
}
