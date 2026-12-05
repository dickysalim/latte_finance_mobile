import { useState } from 'react';

/** The typed fields of a form and what is wrong with each. Changing a field clears its error. */
export function useFields<F extends string>(initial: Record<F, string>) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Partial<Record<F, string>>>({});

  const set =
    (field: F, filter: (text: string) => string = (text) => text) =>
    (text: string) => {
      setValues((v) => ({ ...v, [field]: filter(text) }));
      setErrors((e) => ({ ...e, [field]: undefined }));
    };

  return { values, setValues, errors, setErrors, set };
}
