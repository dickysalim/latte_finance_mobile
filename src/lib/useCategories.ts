import { useEffect, useState } from 'react';

import { listCategories, onCategoriesChanged, type CategoryGroup } from '@/api';

/** The household's groups, read again after a change. `null` until they arrive. */
export function useCategories(): { groups: CategoryGroup[] | null; failed: boolean } {
  const [groups, setGroups] = useState<CategoryGroup[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    const read = () =>
      listCategories()
        .then((found) => alive && setGroups(found))
        .catch(() => alive && setFailed(true));
    void read();
    const stop = onCategoriesChanged(() => void read());
    return () => {
      alive = false;
      stop();
    };
  }, []);
  return { groups, failed };
}
