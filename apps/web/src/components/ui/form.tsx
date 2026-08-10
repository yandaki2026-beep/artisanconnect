import {
  InputHTMLAttributes,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
  LabelHTMLAttributes,
  ReactNode,
} from 'react';

const controlBase =
  'w-full rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink-900 ' +
  'placeholder:text-ink-400 focus:outline-none focus:ring-2 focus:ring-brand-600 focus:border-brand-600';

export function Label({ children, ...rest }: LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label className="mb-1 block text-sm font-medium text-ink-900" {...rest}>
      {children}
    </label>
  );
}

export function Field({
  label,
  hint,
  error,
  htmlFor,
  children,
}: {
  label: ReactNode;
  hint?: string;
  error?: string;
  htmlFor?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <Label htmlFor={htmlFor}>{label}</Label>
      {hint && <p className="mb-1 text-xs text-ink-500">{hint}</p>}
      {children}
      {error && (
        <p role="alert" className="mt-1 text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

export function Input({ ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={controlBase} {...rest} />;
}

export function Textarea({ ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={`${controlBase} min-h-[90px]`} {...rest} />;
}

export function Select({ children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={controlBase} {...rest}>
      {children}
    </select>
  );
}