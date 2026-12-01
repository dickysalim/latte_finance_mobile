import type { AccountType } from '@/api';
import type { AccountField } from '@/lib/accountForm';
import { MoneyField } from './money-field';

type Field = Exclude<AccountField, 'name' | 'opening_balance'>;

type Props = {
  type: AccountType;
  values: Record<Field, string>;
  errors: Partial<Record<Field, string>>;
  set: (field: Field) => (text: string) => void;
};

/** The facts that belong to the type of account: a card's limit and bill day, or a saving's target. */
export function AccountFields({ type, values, errors, set }: Props) {
  if (type === 'credit_card') {
    return (
      <>
        <MoneyField label="Credit limit (Rp)" value={values.credit_limit} onChange={set('credit_limit')} error={errors.credit_limit} />
        <MoneyField label="Bill day" value={values.bill_day} onChange={set('bill_day')} error={errors.bill_day} hint="1 to 31. Empty if unknown." whole />
      </>
    );
  }
  if (type === 'saving_account') {
    return (
      <MoneyField
        label="Saving target (Rp)"
        value={values.target_saving}
        onChange={set('target_saving')}
        error={errors.target_saving}
        hint="Leave empty for no target."
      />
    );
  }
  return null;
}
