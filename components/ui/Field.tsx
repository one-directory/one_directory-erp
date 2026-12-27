import React, { useId } from 'react';

export type FieldOption = string | { value: string; label: string };

interface FieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  hint?: string;
  required?: boolean;
  className?: string;
  placeholder?: string;
  type?: 'text' | 'email' | 'tel' | 'time';
  /** Brings up the number pad on phones. */
  numeric?: boolean;
  /** Shown inside the box, before what is typed. */
  prefix?: string;
  /** Makes it a list to choose from. */
  options?: readonly FieldOption[];
  /** Makes it a box for longer text. */
  rows?: number;
}

export const inputStyles = (error?: string) =>
  `w-full px-3 py-2 text-sm text-[#1E2A32] placeholder:text-[#9AAAB6] bg-white border rounded-[2px] outline-none transition-colors focus:ring-2 ${
    error
      ? 'border-[#8B3A3A] focus:ring-[#8B3A3A]/20'
      : 'border-[#D8D2C8] focus:border-[#2E6E8E] focus:ring-[#2E6E8E]/20'
  }`;

export const labelStyles = 'block text-xs font-semibold text-[#3D4E5C] mb-1.5';

export function FieldNote({ id, error, hint }: { id?: string; error?: string; hint?: string }) {
  if (!error && !hint) return null;
  return (
    <p id={id} className={`text-xs mt-1 ${error ? 'text-[#8B3A3A]' : 'text-[#6B7A87]'}`}>
      {error || hint}
    </p>
  );
}

/** One labelled form field: a text box, a list to choose from, or a box for longer text. */
export function Field({
  label,
  value,
  onChange,
  error,
  hint,
  required,
  className = '',
  placeholder,
  type = 'text',
  numeric,
  prefix,
  options,
  rows,
}: FieldProps) {
  const id = useId();
  const control = {
    id,
    value,
    placeholder,
    'aria-required': required,
    'aria-invalid': Boolean(error),
    'aria-describedby': error || hint ? `${id}-note` : undefined,
    className: `${inputStyles(error)} ${prefix ? 'pl-7' : ''}`,
    onChange: (
      event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
    ) => onChange(event.target.value),
  };

  return (
    <div className={className}>
      <label htmlFor={id} className={labelStyles}>
        {label}
        {required && <span className="text-[#8B3A3A]"> *</span>}
      </label>
      <div className="relative">
        {prefix && (
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-[#6B7A87]" aria-hidden>
            {prefix}
          </span>
        )}
        {options ? (
          <select {...control}>
            {options.map((option) => {
              const { value: key, label: name } =
                typeof option === 'string' ? { value: option, label: option } : option;
              return (
                <option key={key} value={key}>
                  {name}
                </option>
              );
            })}
          </select>
        ) : rows ? (
          <textarea {...control} rows={rows} />
        ) : (
          <input {...control} type={type} inputMode={numeric ? 'decimal' : undefined} />
        )}
      </div>
      <FieldNote id={`${id}-note`} error={error} hint={hint} />
    </div>
  );
}
