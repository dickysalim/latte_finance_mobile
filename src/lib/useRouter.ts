import { useRouter as useExpoRouter } from 'expo-router';
import { useMemo } from 'react';

import { withSlides } from './pageTransitions';

/** Expo's router, with the browser sliding the pages on web. Use this one, not expo-router's. */
export function useRouter() {
  const router = useExpoRouter();
  return useMemo(() => withSlides(router), [router]);
}
