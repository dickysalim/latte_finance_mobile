/** The things a household manages, in the order the Household tab lists them. */
export const HOUSEHOLD_MENU = [
  { key: 'recurring', label: 'Recurring', note: 'Bills and income that repeat will be managed here.' },
  { key: 'loans', label: 'Debts & Loan', note: 'Debts and loans will be managed here.' },
  { key: 'cc-bills', label: 'Credit Card Bills', note: 'Credit card statements will be managed here.' },
  { key: 'budgets', label: 'Budget', note: 'Monthly budgets will be managed here.' },
  { key: 'members', label: 'Household Member', note: 'The people in this household will be listed here.' },
] as const;
