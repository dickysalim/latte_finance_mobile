import { usePathname, type Href } from 'expo-router';
import { useRouter } from '@/lib/useRouter';

/** The page above this one, for when there is no history to return to. */
function parentOf(path: string): string {
  if (path.startsWith('/account-')) return '/accounts';
  if (path === '/transaction-filters') return '/transactions';
  if (path === '/solms-chat') return '/solms';
  if (/^\/manage\/(category-new|category-edit|group-edit)$/.test(path)) return '/manage/categories';
  if (path.startsWith('/manage/')) return '/config';
  return '/';
}

/**
 * Back, which also works on a page that was reloaded or opened from a link: there is no history then,
 * and `router.back()` alone does nothing.
 */
export function useGoBack(): () => void {
  const router = useRouter();
  const path = usePathname();
  return () => (router.canGoBack() ? router.back() : router.replace(parentOf(path) as Href));
}
