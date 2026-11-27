import { usePathname, useRouter, type Href } from 'expo-router';

/** The page above this one, for when there is no history to return to. */
export function parentOf(path: string): string {
  if (path.startsWith('/account-')) return '/accounts';
  if (path === '/solms-chat') return '/solms';
  if (/^\/manage\/(profile|password|settings|delete-account)$/.test(path)) return '/config';
  if (/^\/manage\/(category-new|category-edit|group-edit)$/.test(path)) return '/manage/categories';
  if (path.startsWith('/manage/')) return '/household';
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
