'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import AuthShell from '@/components/AuthShell';
import Button, { buttonClass } from '@/components/ui/Button';
import { FileField, FormError, TextField } from '@/components/ui/Field';
import { api } from '@/lib/api';
import { getErrorMessage } from '@/lib/errors';

async function uploadProfile(file: File): Promise<string> {
  const formData = new FormData();
  formData.append('file', file);
  const res = await fetch('/api/upload', { method: 'POST', body: formData });
  const data: { url?: string; error?: string } = await res.json().catch(() => ({}));
  if (!res.ok || !data.url) throw new Error(data.error ?? 'อัปโหลดรูปไม่สำเร็จ');
  return data.url;
}

export default function RegisterPage() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    users_id: '',
    users_name: '',
    password: '',
    confirmPassword: '',
  });

  // คืนหน่วยความจำของรูป preview เมื่อเปลี่ยนรูปหรือออกจากหน้า
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const selected = e.target.files?.[0] ?? null;
    setFile(selected);
    setPreview(selected ? URL.createObjectURL(selected) : null);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (form.password !== form.confirmPassword) {
      setError('รหัสผ่านทั้งสองช่องไม่ตรงกัน');
      return;
    }

    setError('');
    setIsSaving(true);
    try {
      const profileUrl = file ? await uploadProfile(file) : '';
      await api('/api/users', {
        method: 'POST',
        body: {
          users_id: form.users_id,
          users_name: form.users_name,
          password: form.password,
          users_profile_url: profileUrl,
        },
      });
      router.push('/login');
    } catch (err) {
      setError(getErrorMessage(err));
      setIsSaving(false);
    }
  }

  return (
    <AuthShell title="สมัครสมาชิก" subtitle="สร้างบัญชีเพื่อจัดตารางเรียนและติดตามงานส่ง">
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <TextField
          label="รหัสนักศึกษา"
          name="users_id"
          value={form.users_id}
          onChange={handleChange}
          inputMode="numeric"
          pattern="[0-9]+"
          title="ตัวเลขเท่านั้น"
          autoComplete="off"
          placeholder="เช่น 6501234"
          required
        />
        <TextField
          label="ชื่อผู้ใช้"
          name="users_name"
          value={form.users_name}
          onChange={handleChange}
          autoComplete="username"
          placeholder="ใช้ตอนเข้าสู่ระบบ"
          required
        />
        <TextField
          label="รหัสผ่าน"
          type="password"
          name="password"
          value={form.password}
          onChange={handleChange}
          autoComplete="new-password"
          required
        />
        <TextField
          label="ยืนยันรหัสผ่าน"
          type="password"
          name="confirmPassword"
          value={form.confirmPassword}
          onChange={handleChange}
          autoComplete="new-password"
          required
        />
        <FileField
          label="รูปโปรไฟล์ (ไม่บังคับ)"
          accept="image/jpeg,image/png,image/webp,image/gif"
          onChange={handleFileChange}
        />
        {preview && (
          <Image
            src={preview}
            alt="ตัวอย่างรูปโปรไฟล์"
            width={96}
            height={96}
            unoptimized
            className="size-24 rounded-full object-cover"
          />
        )}

        <FormError>{error}</FormError>
        <div className="flex flex-col gap-2">
          <Button type="submit" pending={isSaving && 'กำลังสร้างบัญชี...'}>
            สร้างบัญชี
          </Button>
          <Link href="/login" className={buttonClass('quiet')}>
            มีบัญชีแล้ว? เข้าสู่ระบบ
          </Link>
        </div>
      </form>
    </AuthShell>
  );
}
