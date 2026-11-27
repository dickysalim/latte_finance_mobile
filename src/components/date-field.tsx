import { useState } from 'react';
import { Keyboard } from 'react-native';

import { longDate } from '@/lib/calendar';
import { DatePicker } from './date-picker';
import { SelectBox } from './select-box';

type Props = { label: string; value: string; onChange: (value: string) => void; error?: string; hint?: string; future?: boolean };

/** A date (YYYY-MM-DD) picked from the calendar. */
export function DateField({ label, value, onChange, error, hint, future }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <SelectBox
        label={label}
        text={longDate(value) || 'Choose a date'}
        error={error}
        hint={hint}
        onPress={() => {
          Keyboard.dismiss();
          setOpen(true);
        }}
      />
      {open ? (
        <DatePicker
          title={label}
          value={value}
          startYear={new Date().getFullYear()}
          future={future}
          onPick={(next) => {
            onChange(next);
            setOpen(false);
          }}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </>
  );
}
