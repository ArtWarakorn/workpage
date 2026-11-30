import {
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';

const CONTROL =
  'w-full min-h-11 rounded-lg border border-edge bg-panel px-3 py-2 text-base text-white placeholder:text-mist hover:border-mist focus:border-sky';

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

export function FileField({ label, className, ...rest }: FieldProps & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <Field label={label} className={className} id={id}>
      <input
        id={id}
        type="file"
        className="w-full rounded-lg border border-edge bg-panel text-sm text-mist file:mr-3 file:min-h-11 file:cursor-pointer file:border-0 file:bg-line file:px-4 file:font-medium file:text-white"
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
    <p role="alert" className={`border-l-2 border-danger pl-3 text-sm text-danger ${className}`}>
      {children}
    </p>
  );
}
