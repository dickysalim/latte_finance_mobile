import { listCategories, onCategoriesChanged } from '@/api';
import { useLoaded } from './useLoaded';

/** The household's groups, read again after a change. `null` until they arrive. */
export function useCategories() {
  const { data: groups, failed } = useLoaded(listCategories, onCategoriesChanged, '', 'categories');
  return { groups, failed };
}
