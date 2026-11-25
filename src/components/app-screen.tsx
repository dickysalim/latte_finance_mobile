import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { maxContentWidth, motion, palette, spacing } from '@/theme';
import { TAB_BAR_ROOM } from './floating-tab-bar';

/**
 * Page frame of the signed-in app: white background, one column, scrolls.
 * `hero` is a full-width block pinned to the top edge (it handles the status bar itself).
 */
export function AppScreen({ children, hero }: { children: ReactNode; hero?: ReactNode }) {
  return (
    <SafeAreaView edges={hero ? [] : ['top']} style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {hero}
        <Animated.View entering={FadeInDown.duration(motion.base)} style={[styles.content, hero ? styles.contentBelowHero : null]}>
          {children}
        </Animated.View>
        <View style={styles.tabBarRoom} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: palette.appBackground },
  scroll: { flexGrow: 1, alignItems: 'center' },
  content: { width: '100%', maxWidth: maxContentWidth, gap: spacing.lg, paddingHorizontal: spacing.md, paddingTop: spacing.lg },
  contentBelowHero: { paddingTop: spacing.lg },
  tabBarRoom: { height: TAB_BAR_ROOM },
});
