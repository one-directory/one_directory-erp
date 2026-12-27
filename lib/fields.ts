/**
 * Readers for values that arrive from a form or an API call. Each one returns the cleaned value,
 * or throws a FieldError with a sentence for the person who typed it. The forms and the API routes
 * share the same readers, so they always agree on what is required.
 */
export class FieldError extends Error {}

export type Reader<T> = (value: unknown) => T;
type Fields = Record<string, Reader<unknown>>;
type Values<F extends Fields> = { [K in keyof F]: ReturnType<F[K]> };
export type FieldErrors<F extends Fields> = Partial<Record<keyof F, string>>;

/** Reads every field. Anything missing counts as blank. */
export function readFields<F extends Fields>(fields: F, body: Record<string, unknown>) {
  const data: Record<string, unknown> = {};
  const errors: Record<string, string> = {};
  for (const [name, read] of Object.entries(fields)) {
    try {
      data[name] = read(body[name]);
    } catch (error) {
      if (!(error instanceof FieldError)) throw error;
      errors[name] = error.message;
    }
  }
  return { data: data as Values<F>, errors: errors as FieldErrors<F> };
}

/** Reads only the fields that were sent, for changes that touch part of a record. */
export function readGivenFields<F extends Fields>(fields: F, body: Record<string, unknown>) {
  const given = Object.fromEntries(Object.entries(fields).filter(([name]) => name in body));
  return readFields(given as Partial<F> & Fields, body);
}

export const firstError = (errors: Record<string, string | undefined>) =>
  Object.values(errors).find(Boolean);

const clean = (value: unknown) =>
  typeof value === 'string' || typeof value === 'number' ? String(value).trim() : '';

export const required =
  <T>(read: Reader<T>, message: string): Reader<NonNullable<T>> =>
  (value) => {
    const result = read(value);
    if (result === null || result === undefined || result === '') throw new FieldError(message);
    return result;
  };

export const text =
  (label: string, max: number): Reader<string> =>
  (value) => {
    const result = clean(value);
    if (result.length > max) throw new FieldError(`${label} can have up to ${max} characters.`);
    return result;
  };

export const choice =
  <T extends string>(options: readonly T[], message: string): Reader<T> =>
  (value) => {
    const found = options.find((option) => option === (value ?? ''));
    if (found === undefined) throw new FieldError(message);
    return found;
  };

export const wholeNumber =
  (label: string, min: number, max: number): Reader<number | null> =>
  (value) => {
    const typed = clean(value);
    if (!typed) return null;
    const result = Number(typed);
    if (!Number.isInteger(result) || result < min || result > max) {
      throw new FieldError(`${label} must be a whole number from ${min} to ${max}.`);
    }
    return result;
  };

export const rupees =
  (label: string, max: number): Reader<number | null> =>
  (value) => {
    const typed = clean(value).replace(/[₹,\s]/g, '');
    if (!typed) return null;
    const result = Number(typed);
    if (!/^\d+(\.\d{1,2})?$/.test(typed) || result < 1 || result > max) {
      throw new FieldError(`${label} must be between ₹1 and ₹${max.toLocaleString('en-IN')}.`);
    }
    return result;
  };

export const clockTime: Reader<string> = (value) => {
  const result = clean(value);
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(result)) throw new FieldError('Enter a time, such as 13:00.');
  return result;
};

export const email: Reader<string> = (value) => {
  const result = clean(value);
  if (result && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(result)) {
    throw new FieldError('Enter a full email address, such as name@example.com.');
  }
  return result;
};

export const wordList =
  (label: string): Reader<string[]> =>
  (value) => {
    const result = [...new Set((Array.isArray(value) ? value : []).map(clean).filter(Boolean))];
    if (result.length > 60) throw new FieldError(`${label}: choose up to 60.`);
    if (result.some((word) => word.length > 60)) {
      throw new FieldError(`${label}: keep each one under 60 characters.`);
    }
    return result;
  };

export const flag: Reader<boolean> = (value) => value === true;
