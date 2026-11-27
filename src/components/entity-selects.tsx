import type { Account, CategoryGroup } from '@/api';
import { palette } from '@/theme';
import { AccountIcon } from './account-icon';
import { GroupIcon } from './group-icon';
import { OptionSelect, type Option } from './option-select';

export const accountOptions = (accounts: Account[]): Option[] =>
  accounts.map((a) => ({ id: a.id, label: a.name, icon: <AccountIcon name={a.icon} color={palette.brand} size={22} /> }));

/** Every category of the groups of one type, each with its icon on its group's colour. */
export const categoryOptions = (groups: CategoryGroup[], type: CategoryGroup['type']): Option[] =>
  groups
    .filter((g) => g.type === type)
    .flatMap((g) => g.categories.map((c) => ({ id: c.id, label: c.name, icon: <GroupIcon icon={c.icon} color={g.color} size={32} /> })));

type Props = { value: string | null; onChange: (id: string) => void; error?: string };

export const AccountSelect = ({ accounts, label = 'Account', ...props }: Props & { accounts: Account[]; label?: string }) => (
  <OptionSelect label={label} noun="account" options={accountOptions(accounts)} {...props} />
);

export const CategorySelect = ({ groups, type, ...props }: Props & { groups: CategoryGroup[]; type: CategoryGroup['type'] }) => (
  <OptionSelect label="Category" options={categoryOptions(groups, type)} {...props} />
);
