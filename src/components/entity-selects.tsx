import type { Account, CategoryGroup } from '@/api';
import { owed } from '@/lib/cardLimit';
import { formatRupiah } from '@/lib/money';
import { palette } from '@/theme';
import { AccountIcon } from './account-icon';
import { CardUsage } from './card-usage';
import { GroupIcon } from './group-icon';
import { OptionSelect, type Option } from './option-select';

export const accountOptions = (accounts: Account[]): Option[] =>
  accounts.map((a) => ({
    id: a.id,
    group: a.type,
    label: a.name,
    icon: <AccountIcon name={a.icon} color={palette.brand} size={22} />,
    // The same figure as on the account's card: a credit card shows what is owed.
    detail: formatRupiah(a.type === 'credit_card' ? owed(a) : a.balance),
    more: a.type === 'credit_card' ? <CardUsage account={a} /> : undefined,
  }));

/** Every category of the groups of one type, each with its icon on its group's colour. */
export const categoryOptions = (groups: CategoryGroup[], type: CategoryGroup['type']): Option[] =>
  groups
    .filter((g) => g.type === type)
    .flatMap((g) => g.categories.map((c) => ({ id: c.id, label: c.name, icon: <GroupIcon icon={c.icon} color={g.color} size={32} /> })));

type Props = { value: string | null; onChange: (id: string) => void; error?: string };

const ACCOUNT_TYPES: { value: Account['type']; label: string }[] = [
  { value: 'bank_account', label: 'Balance' },
  { value: 'credit_card', label: 'Credit Card' },
  { value: 'saving_account', label: 'Saving' },
];

type AccountProps = Props & {
  accounts: Account[];
  label?: string;
  /** False where a credit card cannot be picked. */
  cards?: boolean;
};

export const AccountSelect = ({ accounts, label = 'Account', cards = true, ...props }: AccountProps) => (
  <OptionSelect
    label={label}
    noun="account"
    options={accountOptions(accounts)}
    groups={ACCOUNT_TYPES.filter((t) => cards || t.value !== 'credit_card')}
    {...props}
  />
);

export function CategorySelect({ groups, type, label = 'Category', ...props }: Props & { groups: CategoryGroup[]; type: CategoryGroup['type']; label?: string }) {
  const options = categoryOptions(groups, type);
  return <OptionSelect label={label} noun="category" options={options} icon={options.find((o) => o.id === props.value)?.icon} {...props} />;
}
