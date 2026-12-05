import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { AccountType } from '@/api';
import { ACCOUNT_ICONS, type AccountIconKey } from '@/lib/accountIcons';
import type { AccountField } from '@/lib/accountForm';
import { formatNumber } from '@/lib/money';
import { spacing } from '@/theme';
import { NumberLine, PickLine, TypedLine } from '../form/lines';
import { AccountMark } from '../form/pickers';
import { CalculatorPanel } from '../money-field';
import { ThemedText } from '../themed-text';
import { IconPanel } from './icon-panel';

export const iconName = (key: AccountIconKey) => ACCOUNT_ICONS.find((i) => i.key === key)?.label ?? key;

/** The icon as a line; tapping it opens the icons. */
export function IconLine({ value, onChange, changed }: { value: AccountIconKey; onChange: (key: AccountIconKey) => void; changed?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <PickLine label="Icon" value={iconName(value)} changed={changed} onPress={() => setOpen(true)}>
        <View style={styles.icon}>
          <AccountMark icon={value} size={30} />
          <ThemedText>{iconName(value)}</ThemedText>
        </View>
      </PickLine>
      <IconPanel open={open} value={value} onPick={onChange} onClose={() => setOpen(false)} />
    </>
  );
}

type AmountProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  changed?: boolean;
  /** Read in place of a figure while nothing is entered. */
  guide?: string;
  /** A day or a count: no "Rp", no decimals. */
  whole?: boolean;
  /** A number that is not money, such as a rate: no "Rp". */
  bare?: boolean;
};

/** A money or number line with the app's calculator. A guide in words reads from the left. */
export function AmountLine({ label, value, onChange, error, changed, guide, whole, bare }: AmountProps) {
  const empty = value === '';
  const shown = empty ? (guide ?? (whole ? 'Unknown' : bare ? '0' : 'Rp 0')) : whole ? value : `${bare ? '' : 'Rp '}${formatNumber(Number(value))}`;
  return (
    <CalculatorPanel value={value} onChange={onChange} whole={whole}>
      {({ show }) => <NumberLine label={label} empty={empty} shown={shown} error={error} changed={changed} instead atStart={empty && !!guide && !error} onPress={show} />}
    </CalculatorPanel>
  );
}

type Field = Exclude<AccountField, 'opening_balance'>;
export type FactsProps = {
  type: AccountType;
  values: Record<Field, string>;
  errors: Partial<Record<Field, string>>;
  set: (field: Field) => (text: string) => void;
  changed?: Partial<Record<Field, boolean>>;
};

export function NameLine({ values, errors, set, changed }: Omit<FactsProps, 'type'>) {
  return <TypedLine label="Name" value={values.name} onChangeText={set('name')} error={errors.name} changed={changed?.name} maxLength={60} placeholder="Account name" autoCapitalize="words" />;
}

/** The lines that belong to the type of account: a card's limit and bill day, or a saving's target. */
export function factLines({ type, values, errors, set, changed }: FactsProps) {
  if (type === 'credit_card') {
    return [
      <AmountLine key="limit" label="Credit limit" value={values.credit_limit} onChange={set('credit_limit')} error={errors.credit_limit} changed={changed?.credit_limit} />,
      <AmountLine key="bill" label="Bill day" value={values.bill_day} onChange={set('bill_day')} error={errors.bill_day} changed={changed?.bill_day} whole />,
    ];
  }
  if (type === 'saving_account') {
    return [<AmountLine key="target" label="Saving target" value={values.target_saving} onChange={set('target_saving')} error={errors.target_saving} changed={changed?.target_saving} guide="Add saving target (optional)" />];
  }
  return [];
}

const styles = StyleSheet.create({
  icon: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
