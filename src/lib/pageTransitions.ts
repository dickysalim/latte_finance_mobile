import type { useRouter } from 'expo-router';

type Router = ReturnType<typeof useRouter>;

/** Native: pages and tabs already animate off the JS thread, so nothing is replaced. See pageTransitions.web.ts. */
export const pageTransitionsOn: boolean = false;
export function installPageTransitions() {}
export const withSlides = (router: Router) => router;
export const slideToTab = (_to: string, call: () => void) => call();
