import { useCallback, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { FieldFocusContext, useFieldFocus } from '@/lib/fieldFocus';
import { PanelSpaceContext, type MakeRoom } from '@/lib/panelSpace';
import { useKeyboardOpen } from '@/lib/useKeyboardOpen';
import { useWebKeyboardInset } from '@/lib/useWebKeyboardInset';
import { useWebTyping } from '@/lib/useWebTyping';
import { maxContentWidth, palette, spacing, stickyBottom } from '@/theme';

/**
 * Page frame: warm background, one centred column, keyboard aware.
 */
export function Screen({
  children,
  align = 'center',
  footer,
  floating,
}: {
  children: ReactNode;
  align?: 'center' | 'top';
  footer?: ReactNode;
  /** A round button over the page, at the bottom right. The page can be scrolled clear of it. */
  floating?: ReactNode;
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
            offset.current = e.nativeEvent.contentOffset.y;
          }}
          scrollEventThrottle={16}
          contentContainerStyle={[styles.scroll, align === 'top' && styles.scrollTop, !!floating && styles.clear, panel > 0 && { paddingBottom: panel + panelGap }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.content}>
            <PanelSpaceContext value={makeRoom}>
              <FieldFocusContext value={reportFocus}>{children}</FieldFocusContext>
            </PanelSpaceContext>
          </View>
        </ScrollView>
        {/* The safe area view already pads by the bottom inset, so the footer adds only the rest of the distance. */}
        {/* Hidden while typing, so the space goes to the field. The page above does not move. */}
        {footer && !typing ? (
          <View style={[styles.footer, { paddingBottom: Math.max(0, stickyBottom - insets.bottom) }]}>
            <View style={styles.footerInner}>{footer}</View>
          </View>
        ) : null}
        {floating && !typing ? (
          <View pointerEvents="box-none" style={[styles.floating, { bottom: Math.max(0, stickyBottom - insets.bottom) }]}>
            <View pointerEvents="box-none" style={styles.floatingColumn}>
              {floating}
            </View>
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/** Between a field and the bottom panel it works with. */
const panelGap = 48;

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
  clear: { paddingBottom: stickyBottom + 70 },
  floating: { position: 'absolute', left: 0, right: 0, alignItems: 'center', paddingHorizontal: spacing.md },
  floatingColumn: { width: '100%', maxWidth: maxContentWidth, alignItems: 'flex-end' },
  // Pinned under the scrolling content, so the main button never moves when the form above it grows or shrinks.
  footer: { alignItems: 'center', paddingHorizontal: spacing.md, paddingTop: spacing.md, backgroundColor: palette.background },
  footerInner: { width: '100%', maxWidth: maxContentWidth, gap: spacing.sm },
  content: { width: '100%', maxWidth: maxContentWidth, gap: spacing.lg },
});
