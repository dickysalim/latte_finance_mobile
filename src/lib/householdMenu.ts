/** The things a household manages, in the order the Household tab lists them. */
export const HOUSEHOLD_MENU = [
  { key: 'recurring', label: 'Recurring' },
  { key: 'loans', label: 'Loan' },
  { key: 'lend-borrow', label: 'Lend & Borrow' },
  { key: 'cc-bills', label: 'Credit Card Bills' },
  { key: 'budgets', label: 'Budget' },
  { key: 'categories', label: 'Category' },
  { key: 'members', label: 'Household Member' },
] as const;

/** The Config tab's pages, each with its own route under /manage. */
export const EDIT_MENU = [
  { key: 'profile', label: 'My Profile' },
  { key: 'password', label: 'Change Password' },
  { key: 'settings', label: 'Household Settings' },
] as const;
