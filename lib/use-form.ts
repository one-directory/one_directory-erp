import { useState } from 'react';

/** What has been typed into a form, and what is wrong with it. */
export function useForm<T extends Record<string, unknown>>(initial: T) {
  const [start] = useState(initial);
  const [values, setValues] = useState(start);
  const [errors, setErrors] = useState<Partial<Record<keyof T, string>>>({});

  /** Only the values that differ from how the form opened. */
  const changes = Object.fromEntries(
    Object.entries(values).filter(([name, value]) => value !== start[name])
  );

  /** Connects a Field to one of the values. */
  const field = <K extends keyof T>(name: K) => ({
    value: values[name],
    error: errors[name],
    onChange: (value: T[K]) => {
      setValues((current) => ({ ...current, [name]: value }));
      setErrors((current) => ({ ...current, [name]: undefined }));
    },
  });

  return { values, changes, changed: Object.keys(changes).length > 0, setErrors, field };
}
