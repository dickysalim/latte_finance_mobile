import { invalidate, shared } from './cache';
import { authedPost } from './session';

export type CategoryGroup = {
  id: string;
  name: string;
  type: 'expense' | 'income';
  icon: string;
  /** The circle behind the icon, as #RRGGBB. */
  color: string;
  /** A budget is on the group, so it cannot be deleted. */
  has_budget?: boolean;
  /** Each has its own icon; the circle behind it takes the group's colour. `used`: a budget, recurring item or loan holds on to it. */
  categories: { id: string; name: string; icon: string; is_active: boolean; used?: boolean }[];
};

export const listCategories = () => shared('categories', ['categories'], () => authedPost<{ groups: CategoryGroup[] }>('/category-list').then((r) => r.groups));

const listeners = new Set<() => void>();
const changed = () => {
  invalidate('categories');
  listeners.forEach((l) => l());
};

/** The Category page calls this to refresh when something was added or changed. Returns the way to stop listening. */
export function onCategoriesChanged(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export async function createGroup(input: { name: string; type: CategoryGroup['type']; icon: string; color: string }): Promise<string> {
  const { id } = await authedPost<{ id: string }>('/group-create', input);
  changed();
  return id;
}

export async function updateGroup(id: string, input: { name: string; icon: string; color: string }): Promise<void> {
  await authedPost('/group-update', { id, ...input });
  changed();
}

export async function updateCategory(id: string, input: { name: string; icon: string; group_id: string }): Promise<void> {
  await authedPost('/category-update', { id, ...input });
  changed();
}

export async function createCategory(input: { group_id: string; name: string; icon: string }): Promise<string> {
  const { id } = await authedPost<{ id: string }>('/category-create', input);
  changed();
  return id;
}

/** Its transactions stay and show it as "(Deleted)". */
export async function deleteCategory(id: string): Promise<void> {
  await authedPost('/category-delete', { id });
  changed();
}

/** Only a group with no categories left can go. */
export async function deleteGroup(id: string): Promise<void> {
  await authedPost('/group-delete', { id });
  changed();
}
