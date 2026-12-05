import { useState } from 'react';
import { Keyboard } from 'react-native';

import { longDate } from '@/lib/calendar';
import { DatePicker } from '../date-picker';
import { PickLine } from './lines';

type Props = {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  changed?: boolean;
  /** Read while there is no date. */
  empty?: string;
  /** Days after today can be picked. */
  future?: boolean;
  /** The first day that can be picked. */
  min?: string;
  /** Picking only chooses; a button saying this confirms. The calendar opens on `from`. */
  confirm?: { from: string; title: (value: string) => string };
  /** Three letter months in the calendar. */
  short?: boolean;
};

/** A date (YYYY-MM-DD) as a line, picked from the calendar. */
export function DateLine({ label = 'Date', value, onChange, error, changed, empty = 'Choose a date', future, min, confirm, short }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <PickLine
        label={label}
        value={longDate(value) || empty}
        empty={!value}
        error={error}
        changed={changed}
        onPress={() => {
          Keyboard.dismiss();
          setOpen(true);
        }}
      />
      {open ? (
        <DatePicker
          title={label}
          value={value || confirm?.from || ''}
          startYear={new Date().getFullYear()}
          future={future}
          min={min}
          confirm={confirm?.title}
          short={short}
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
