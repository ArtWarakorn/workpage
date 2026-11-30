'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type ChangeEvent, type FormEvent } from 'react';
import AuthShell from '@/components/AuthShell';
import Button, { buttonClass } from '@/components/ui/Button';
import { FormError, TextField } from '@/components/ui/Field';
import { api } from '@/lib/api';
import { getErrorMessage } from '@/lib/errors';

export default function LoginPage() {
  const router = useRouter();
  const [form, setForm] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    try {
      const { encryptedId } = await api<{ encryptedId: string }>('/api/login', { method: 'POST', body: form });
      router.push(`/dashboard/${encryptedId}`);
    } catch (err) {
      setError(getErrorMessage(err));
      setIsLoading(false);
    }
  }

  return (
    <AuthShell title="เข้าสู่ระบบ" subtitle="จัดการตารางเรียนและงานส่งในที่เดียว">
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <FormError>{error}</FormError>
        <TextField
          label="ชื่อผู้ใช้"
          name="username"
          value={form.username}
          onChange={handleChange}
          autoComplete="username"
          required
        />
        <TextField
          label="รหัสผ่าน"
          type="password"
          name="password"
          value={form.password}
          onChange={handleChange}
          autoComplete="current-password"
          required
        />
        <div className="mt-2 flex flex-col gap-2">
          <Button type="submit" pending={isLoading && 'กำลังเข้าสู่ระบบ...'}>
            เข้าสู่ระบบ
          </Button>
          <Link href="/register" className={buttonClass('quiet')}>
            ยังไม่มีบัญชี? สมัครสมาชิก
          </Link>
        </div>
      </form>
    </AuthShell>
  );
}
