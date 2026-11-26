import { authedPost } from './session';

export type CategoryGroup = {
  id: string;
  name: string;
  type: 'expense' | 'income';
  icon: string;
  categories: { id: string; name: string; is_active: boolean }[];
};

export const listCategories = () => authedPost<{ groups: CategoryGroup[] }>('/category-list').then((r) => r.groups);
