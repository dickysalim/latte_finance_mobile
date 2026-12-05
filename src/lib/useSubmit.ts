import { useState } from 'react';

import { toFormProblem } from './errors';
import { useGoBack } from './useGoBack';

type Errors = Record<string, string | undefined>;

/**
 * Saving a form and going back. `check` returns what is wrong by field; `taken` names the field
 * that a refusal belongs to, by the worker's error code. `stay` keeps the page after saving.
 */
export function useSubmit(fallback: string, taken: Record<string, string> = {}, stay = false) {
  const goBack = useGoBack();
  const [errors, setErrors] = useState<Errors>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(check: Errors, save: () => Promise<void>) {
    const found = Object.fromEntries(Object.entries(check).filter(([, m]) => m));
    setErrors(found);
    setNotice(null);
    if (Object.keys(found).length > 0) return;
    setBusy(true);
    try {
      await save();
      if (!stay) goBack();
    } catch (error) {
      const p = toFormProblem(error);
      const field = taken[p.code];
      if (field) setErrors({ [field]: p.message });
      else if (Object.keys(p.fields).length > 0) setErrors(p.fields);
      else setNotice(p.message ?? fallback);
    } finally {
      setBusy(false);
    }
  }

  /** Wraps a field's setter so that changing it clears its error. */
  const clear =
    <T,>(field: string, set: (value: T) => void) =>
    (value: T) => {
      set(value);
      setErrors((e) => ({ ...e, [field]: undefined }));
    };

  return { errors, notice, busy, submit, clear };
}
