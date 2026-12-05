import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { timed } from '@/lib/motion';
import { nativeDriver } from '@/lib/nativeDriver';
import { pageSpec } from '@/lib/transitions';
import { web } from '@/lib/webMotion';
import { palette, spacing, roundButton } from '@/theme';
import { ChevronIcon } from './icons';
import { PanelHeader } from './panel-header';

type Props = {
  open: boolean;
  title: string;
  onClose: () => void;
  /** Stays in place above the choices, such as the search field. */
  top?: ReactNode;
  children: ReactNode;
};

/**
 * A full screen of choices with Back, a part that stays on top and a part that scrolls.
 * It comes in from the right and leaves the same way, like a page.
 */
export function PickerModal({ open, title, onClose, top, children }: Props) {
  const { width } = useWindowDimensions();
  // 0: off to the right. 1: in place.
  const [shown] = useState(() => new Animated.Value(0));
  // Kept up until it has slid out.
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);

  const page = useRef<View>(null);
  useLayoutEffect(() => {
    if (!web || !mounted) return;
    const node = page.current as unknown as HTMLElement | null;
    const away = { transform: 'translateX(100%)' };
    const there = { transform: 'translateX(0)' };
    const run = node?.animate?.(open ? [away, there] : [there, away], { duration: timed(pageSpec.open.config.duration), easing: 'cubic-bezier(0.65, 0, 0.35, 1)', fill: 'both' });
    if (!open) {
      if (run) run.onfinish = () => setMounted(false);
      else setMounted(false);
    }
    return () => run?.cancel();
  }, [open, mounted]);

  useEffect(() => {
    if (web) return;
    const run = Animated.timing(shown, { toValue: open ? 1 : 0, ...pageSpec.open.config, duration: timed(pageSpec.open.config.duration), useNativeDriver: nativeDriver });
    run.start(({ finished }) => finished && !open && setMounted(false));
    return () => run.stop();
  }, [open, shown]);

  if (!mounted) return null;
  const translateX = shown.interpolate({ inputRange: [0, 1], outputRange: [width, 0] });
  return (
    <Modal visible transparent animationType="none" onRequestClose={onClose}>
      <Animated.View ref={page as never} pointerEvents={open ? 'auto' : 'none'} style={[styles.page, !web && { transform: [{ translateX }] }]}>
        <SafeAreaView style={styles.panel}>
          <View style={styles.header}>
            <PanelHeader
              title={title}
              left={
                <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} hitSlop={8} style={styles.back}>
                  <ChevronIcon color={palette.textHeading} direction="left" />
                </Pressable>
              }
            />
            {top}
          </View>
          <ScrollView contentContainerStyle={styles.choices} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
        </SafeAreaView>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  panel: { flex: 1, backgroundColor: palette.background },
  header: { gap: spacing.md, padding: spacing.md },
  back: roundButton,
  choices: { paddingHorizontal: spacing.sm, paddingBottom: 46 },
});
