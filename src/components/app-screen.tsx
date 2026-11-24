import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { maxContentWidth, motion, palette, spacing } from '@/theme';
import { TAB_BAR_ROOM } from './floating-tab-bar';

/** Page frame of the signed-in app: cream background, one column from the top, scrolls. */
export function AppScreen({ children }: { children: ReactNode }) {
  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Animated.View entering={FadeInDown.duration(motion.base)} style={styles.content}>
          {children}
        </Animated.View>
        <View style={styles.tabBarRoom} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: palette.appBackground },
  scroll: { flexGrow: 1, alignItems: 'center', paddingHorizontal: spacing.md, paddingTop: spacing.lg },
  content: { width: '100%', maxWidth: maxContentWidth, gap: spacing.lg },
  tabBarRoom: { height: TAB_BAR_ROOM },
});
