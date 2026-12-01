import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTyping } from '@/lib/useTyping';
import { maxContentWidth, palette, spacing, stickyBottom } from '@/theme';
import { TAB_BAR_ROOM } from './floating-tab-bar';
import { HERO_TOP } from './hero-backdrop';
import { StatusBarFill } from './status-bar-fill';

/** The tab bar with the raised Solms circle. */
const BAR_HEIGHT = 80;

/**
 * Page frame of the signed-in app: white background, one column, scrolls.
 * `hero` is a full-width block pinned to the top edge (it handles the status bar itself).
 */
export function AppScreen({ children, hero, floating }: { children: ReactNode; hero?: ReactNode; floating?: ReactNode }) {
  const insets = useSafeAreaInsets();
  const typing = useTyping();
  return (
    <SafeAreaView edges={hero ? [] : ['top']} style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {hero}
        <View style={[styles.content, hero ? styles.contentBelowHero : null]}>
          {children}
        </View>
        {/* With a floating button, the last row must scroll up past it too. */}
        <View style={[styles.tabBarRoom, floating ? styles.floatingRoom : null]} />
      </ScrollView>
      {hero ? <StatusBarFill color={HERO_TOP} /> : null}
      {/* Stays put above the tab bar while the page scrolls, on the right of the content column. Leaves with it while typing. */}
      {floating && !typing ? (
        <View pointerEvents="box-none" style={[styles.floating, { bottom: Math.max(insets.bottom, stickyBottom) + BAR_HEIGHT + spacing.md }]}>
          <View pointerEvents="box-none" style={styles.floatingColumn}>
            {floating}
          </View>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: palette.appBackground },
  scroll: { flexGrow: 1, alignItems: 'center' },
  content: { width: '100%', maxWidth: maxContentWidth, gap: spacing.lg, paddingHorizontal: spacing.md, paddingTop: spacing.lg },
  contentBelowHero: { paddingTop: spacing.lg },
  tabBarRoom: { height: TAB_BAR_ROOM },
  floatingRoom: { height: TAB_BAR_ROOM + 76 },
  floating: { position: 'absolute', left: 0, right: 0, alignItems: 'center', paddingHorizontal: spacing.md },
  floatingColumn: { width: '100%', maxWidth: maxContentWidth, alignItems: 'flex-end' },
});
