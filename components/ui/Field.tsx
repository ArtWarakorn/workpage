'use client';

import {
  useId,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';

const CONTROL =
  'w-full min-h-11 rounded-lg border border-edge bg-sunken px-3 py-2 text-base text-white transition-colors duration-150 placeholder:text-mist hover:border-white focus:border-blue focus:outline-blue';

interface FieldProps {
  label: string;
  className?: string;
}

function Field({ label, className = '', id, children }: FieldProps & { id: string; children: ReactNode }) {
  return (
    <div className={`flex min-w-0 flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className="text-sm font-medium text-mist">
        {label}
      </label>
      {children}
    </div>
  );
}

export function TextField({ label, className, ...rest }: FieldProps & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <Field label={label} className={className} id={id}>
      <input id={id} className={CONTROL} {...rest} />
    </Field>
  );
}

export function PasswordField({ label, className, ...rest }: FieldProps & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  return (
    <Field label={label} className={className} id={id}>
      <div className="relative">
        <input id={id} className={`${CONTROL} pr-16`} {...rest} type={visible ? 'text' : 'password'} />
        <button
          type="button"
          className="absolute inset-y-0 right-0 min-w-14 rounded-r-lg px-3 text-sm text-sky hover:text-white"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
        >
          {visible ? 'ซ่อน' : 'แสดง'}
        </button>
      </div>
    </Field>
  );
}

export function FileField({ label, className, ...rest }: FieldProps & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <Field label={label} className={className} id={id}>
      <input
        id={id}
        type="file"
        className="w-full rounded-lg border border-edge bg-sunken text-sm text-mist file:mr-3 file:min-h-11 file:cursor-pointer file:border-0 file:bg-raised file:px-4 file:font-medium file:text-white"
        {...rest}
      />
    </Field>
  );
}

export function SelectField({ label, className, ...rest }: FieldProps & SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId();
  return (
    <Field label={label} className={className} id={id}>
      <select id={id} className={CONTROL} {...rest} />
    </Field>
  );
}

export function TextAreaField({ label, className, ...rest }: FieldProps & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  return (
    <Field label={label} className={className} id={id}>
      <textarea id={id} className={CONTROL} {...rest} />
    </Field>
  );
}

export function FormError({ children, className = '' }: { children: ReactNode; className?: string }) {
  if (!children) return null;
  return (
    <p role="alert" className={`border-l-2 border-unsent pl-3 text-sm text-unsent ${className}`}>
      {children}
    </p>
  );
}
