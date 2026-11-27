/** The things a household manages, in the order the Household tab lists them. */
export const HOUSEHOLD_MENU = [
  { key: 'recurring', label: 'Recurring', note: 'Bills and income that repeat will be managed here.' },
  { key: 'loans', label: 'Loan', note: 'Instalment loans, such as a car lease or a home loan, will be managed here.' },
  { key: 'lend-borrow', label: 'Lend & Borrow', note: 'Cash borrowed from or lent to someone will be managed here.' },
  { key: 'cc-bills', label: 'Credit Card Bills', note: 'Credit card statements will be managed here.' },
  { key: 'budgets', label: 'Budget', note: 'Monthly budgets will be managed here.' },
  { key: 'categories', label: 'Category', note: 'Income and expense categories will be managed here.' },
  { key: 'members', label: 'Household Member', note: 'The people in this household will be listed here.' },
] as const;

/** The Config tab's pages, each with its own route under /manage. */
export const EDIT_MENU = [
  { key: 'profile', label: 'My Profile' },
  { key: 'password', label: 'Change Password' },
  { key: 'settings', label: 'Household Settings' },
] as const;
