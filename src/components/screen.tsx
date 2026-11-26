import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { useWebKeyboardInset } from '@/lib/useWebKeyboardInset';
import { maxContentWidth, motion, palette, spacing, stickyBottom } from '@/theme';

/**
 * Page frame: warm background, one centred column, keyboard aware.
 * The content rises in once on mount (Reanimated drops this to a fade when the user asked for reduced motion).
 */
export function Screen({ children, align = 'center', footer }: { children: ReactNode; align?: 'center' | 'top'; footer?: ReactNode }) {
  const insets = useSafeAreaInsets();
  const covered = useWebKeyboardInset();
  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={[styles.flex, covered > 0 && { paddingBottom: covered }]} behavior={Platform.OS === 'web' ? undefined : 'padding'}>
        <ScrollView
          contentContainerStyle={[styles.scroll, align === 'top' && styles.scrollTop]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* A top-aligned screen is pushed by the stack, which slides it in; the rise would fight that. */}
          <Animated.View entering={align === 'top' ? undefined : FadeInDown.duration(motion.base)} style={styles.content}>
            {children}
          </Animated.View>
        </ScrollView>
        {/* The safe area view already pads by the bottom inset, so the footer adds only the rest of the distance. */}
        {footer ? (
          <View style={[styles.footer, { paddingBottom: covered > 0 ? spacing.sm : Math.max(0, stickyBottom - insets.bottom) }]}>
            <View style={styles.footerInner}>{footer}</View>
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/** A group of items with one tight rhythm; use between a heading and its body. */
export function Stack({ gap = 'md', children }: { gap?: keyof typeof spacing; children: ReactNode }) {
  return <View style={{ gap: spacing[gap] }}>{children}</View>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: palette.background },
  flex: { flex: 1 },
  scroll: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xl,
  },
  scrollTop: { justifyContent: 'flex-start' },
  // Pinned under the scrolling content, so the main button never moves when the form above it grows or shrinks.
  footer: { alignItems: 'center', paddingHorizontal: spacing.md, paddingTop: spacing.md, backgroundColor: palette.background },
  footerInner: { width: '100%', maxWidth: maxContentWidth, gap: spacing.sm },
  content: { width: '100%', maxWidth: maxContentWidth, gap: spacing.lg },
});
