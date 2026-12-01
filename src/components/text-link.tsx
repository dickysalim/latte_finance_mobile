import { Link, type Href } from 'expo-router';
import { StyleSheet } from 'react-native';

import { pageTransitionsOn } from '@/lib/pageTransitions';
import { useRouter } from '@/lib/useRouter';
import { fontFamily, palette, type } from '@/theme';

/** Inline navigation link in the body text style, underlined so it reads as a link. */
export function TextLink({ href, children }: { href: Href; children: string }) {
  const router = useRouter();
  // A Link moves without the router, so on web it is handed over to get the same slide. A click with a modifier key
  // is left to the browser.
  const slide = (e: { preventDefault: () => void; metaKey?: boolean; ctrlKey?: boolean; shiftKey?: boolean }) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    router.navigate(href);
  };
  return (
    <Link href={href} onPress={pageTransitionsOn ? slide : undefined} style={styles.link}>
      {children}
    </Link>
  );
}

const styles = StyleSheet.create({
  link: {
    ...type.body,
    fontFamily: fontFamily.bodySemiBold,
    color: palette.textHeading,
    textDecorationLine: 'underline',
  },
});
