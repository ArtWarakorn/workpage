import type { ButtonHTMLAttributes } from 'react';
import Spinner from './Spinner';

const BASE =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 font-semibold transition-[background-color,border-color,color,scale] duration-150 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100';

const VARIANTS = {
  primary: 'bg-blue text-ink hover:bg-sky',
  secondary: 'border border-edge text-white hover:border-sky hover:text-sky',
  quiet: 'text-mist hover:bg-raised hover:text-white',
  danger: 'text-unsent hover:bg-unsent hover:text-ink',
  dangerSolid: 'bg-unsent text-ink hover:bg-white hover:text-invert',
};

export type ButtonVariant = keyof typeof VARIANTS;

/** ใช้กับ <Link> ที่ต้องหน้าตาเหมือนปุ่ม */
export function buttonClass(variant: ButtonVariant = 'primary', className = ''): string {
  return `${BASE} ${VARIANTS[variant]} ${className}`;
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  /** ข้อความระหว่างรอ ถ้ามีค่าจะแสดง spinner และกดซ้ำไม่ได้ */
  pending?: string | false;
}

export default function Button({ variant, pending, className, disabled, children, type = 'button', ...rest }: ButtonProps) {
  return (
    <button type={type} className={buttonClass(variant, className)} disabled={disabled || Boolean(pending)} {...rest}>
      {pending ? (
        <>
          <Spinner /> {pending}
        </>
      ) : (
        children
      )}
    </button>
  );
}
