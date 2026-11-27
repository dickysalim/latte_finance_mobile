import { useCallback, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { FieldFocusContext, useFieldFocus } from '@/lib/fieldFocus';
import { PanelSpaceContext, type MakeRoom } from '@/lib/panelSpace';
import { useKeyboardOpen } from '@/lib/useKeyboardOpen';
import { useWebKeyboardInset } from '@/lib/useWebKeyboardInset';
import { useWebTyping } from '@/lib/useWebTyping';
import { maxContentWidth, motion, palette, spacing, stickyBottom } from '@/theme';

/**
 * Page frame: warm background, one centred column, keyboard aware.
 * The content rises in once on mount (Reanimated drops this to a fade when the user asked for reduced motion).
 */
export function Screen({
  children,
  align = 'center',
  footer,
  onEndReached,
}: {
  children: ReactNode;
  align?: 'center' | 'top';
  footer?: ReactNode;
  /** Called when the page is scrolled near its end, or is too short to scroll. May be called more than once. */
  onEndReached?: () => void;
}) {
  const insets = useSafeAreaInsets();
  const covered = useWebKeyboardInset();
  // Native has keyboard events. The web has none: the keyboard either covers the page or shrinks it.
  const nativeKeyboard = useKeyboardOpen(false);
  const webTyping = useWebTyping();
  const [fieldFocused, reportFocus] = useFieldFocus(nativeKeyboard);
  const typing = fieldFocused || nativeKeyboard || covered > 0 || webTyping;
  // A bottom panel such as the calculator lies over the page: its field is moved to sit just above it.
  const [panel, setPanel] = useState(0);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const offset = useRef(0);
  const viewHeight = useRef(0);
  const { height: windowHeight } = useWindowDimensions();
  const makeRoom = useCallback<MakeRoom>(
    (field, panelHeight) => {
      setPanel(panelHeight);
      if (!field || !panelHeight) return;
      // Waits for the new padding, otherwise there is nothing to scroll into yet.
      setTimeout(() => {
        field.measureInWindow?.((_x, y, _width, height) => {
          // Never past the start of the page: a field near the top stays where it is.
          const target = offset.current + y + height + panelGap - (windowHeight - panelHeight);
          scroll.current?.scrollTo({ y: Math.max(0, target), animated: true });
        });
      }, 50);
    },
    [windowHeight],
  );
  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={[styles.flex, covered > 0 && { paddingBottom: covered }]} behavior={Platform.OS === 'web' ? undefined : 'padding'}>
        <ScrollView
          ref={scroll}
          onScroll={(e) => {
            const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
            offset.current = contentOffset.y;
            if (contentOffset.y + layoutMeasurement.height >= contentSize.height - endDistance) onEndReached?.();
          }}
          onLayout={(e) => {
            viewHeight.current = e.nativeEvent.layout.height;
          }}
          onContentSizeChange={(_width, height) => {
            if (viewHeight.current > 0 && height <= viewHeight.current) onEndReached?.();
          }}
          scrollEventThrottle={16}
          contentContainerStyle={[styles.scroll, align === 'top' && styles.scrollTop, panel > 0 && { paddingBottom: panel + panelGap }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* A top-aligned screen is pushed by the stack, which slides it in; the rise would fight that. */}
          <Animated.View entering={align === 'top' ? undefined : FadeInDown.duration(motion.base)} style={styles.content}>
            <PanelSpaceContext value={makeRoom}>
              <FieldFocusContext value={reportFocus}>{children}</FieldFocusContext>
            </PanelSpaceContext>
          </Animated.View>
        </ScrollView>
        {/* The safe area view already pads by the bottom inset, so the footer adds only the rest of the distance. */}
        {/* Hidden while typing, so the space goes to the field. The page above does not move. */}
        {footer && !typing ? (
          <View style={[styles.footer, { paddingBottom: Math.max(0, stickyBottom - insets.bottom) }]}>
            <View style={styles.footerInner}>{footer}</View>
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/** Between a field and the bottom panel it works with. */
const panelGap = 48;

/** How close to the end of the page counts as reaching it. */
const endDistance = 120;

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
