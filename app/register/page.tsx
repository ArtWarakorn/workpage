'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import AuthShell from '@/components/AuthShell';
import Button, { buttonClass } from '@/components/ui/Button';
import { FileField, FormError, PasswordField, TextField } from '@/components/ui/Field';
import { api } from '@/lib/api';
import { getErrorMessage } from '@/lib/errors';
import { MAX_IMAGE_BYTES } from '@/lib/image';

export default function RegisterPage() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [imageFailed, setImageFailed] = useState(false);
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
    // Vercel ปฏิเสธ body ที่เกิน 4.5 MB ก่อนถึง API จึงต้องบอกผู้ใช้ตั้งแต่ตรงนี้
    if (file && file.size > MAX_IMAGE_BYTES) {
      setError('รูปต้องมีขนาดไม่เกิน 4 MB');
      return;
    }

    setError('');
    setIsSaving(true);
    try {
      const body = new FormData();
      body.set('users_id', form.users_id);
      body.set('users_name', form.users_name);
      body.set('password', form.password);
      if (file) body.set('file', file);
      const result = await api<{ imageSaved?: boolean }>('/api/users', { method: 'POST', body });
      if (result.imageSaved === false) {
        setImageFailed(true);
        return;
      }
      router.push('/login');
    } catch (err) {
      setError(getErrorMessage(err));
      setIsSaving(false);
    }
  }

  if (imageFailed) {
    return (
      <AuthShell title="สร้างบัญชีแล้ว" subtitle="บัญชีใช้งานได้ตามปกติ แต่บันทึกรูปโปรไฟล์ไม่สำเร็จ">
        <Link href="/login" className={buttonClass('primary', 'w-full')}>
          เข้าสู่ระบบ
        </Link>
      </AuthShell>
    );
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
          pattern="[0-9]{1,9}"
          title="ตัวเลขไม่เกิน 9 หลัก"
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
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          placeholder="ใช้ตอนเข้าสู่ระบบ"
          minLength={3}
          maxLength={50}
          required
        />
        <PasswordField
          label="รหัสผ่าน (อย่างน้อย 8 ตัวอักษร)"
          name="password"
          value={form.password}
          onChange={handleChange}
          autoComplete="new-password"
          minLength={8}
          required
        />
        <PasswordField
          label="ยืนยันรหัสผ่าน"
          name="confirmPassword"
          value={form.confirmPassword}
          onChange={handleChange}
          autoComplete="new-password"
          minLength={8}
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
