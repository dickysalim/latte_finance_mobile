import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { formatRupiah } from '@/lib/money';
import { fontFamily, maxContentWidth, palette, radius, spacing } from '@/theme';
import { HeroBackdrop } from './hero-backdrop';
import { BellIcon, EyeIcon, SwapIcon } from './icons';
import { ThemedText } from './themed-text';

type Props = {
  title: 'Net Balance' | 'Net Worth';
  /** Tapping the title flips between the two. */
  onSwitch: () => void;
  /** Whole rupiah. null while it is still being read. */
  amount: number | null;
  /** What the shown cycle added or took off. null while it is still being read. */
  changeFromLastMonth: number | null;
  /** Invites waiting: the bell carries a dot. */
  waiting?: number;
  onBell?: () => void;
  /** Shown under the change line, inside the hero. */
  children?: ReactNode;
};

const UP = '#8EE3A8';
const DOWN = '#FF9C94';

/** Espresso hero at the top of Home: Net Balance or Net Worth, the headline number and the change since last month. */
export function BalanceHero({ title, onSwitch, amount, changeFromLastMonth, waiting = 0, onBell, children }: Props) {
  const insets = useSafeAreaInsets();
  const [hidden, setHidden] = useState(false);
  const up = (changeFromLastMonth ?? 0) >= 0;
  const change = changeFromLastMonth === null ? 'Rp …' : `${up ? '▲ +' : '▼ -'}${formatRupiah(Math.abs(changeFromLastMonth))}`;

  return (
    <View style={styles.float}>
    <View style={[styles.hero, { paddingTop: insets.top + spacing.md }]}>
      <HeroBackdrop />
      <View style={styles.inner}>
        <View style={styles.topRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={waiting ? `Notifications, ${waiting} waiting` : 'Notifications'}
            onPress={onBell}
            style={styles.bell}
          >
            <BellIcon color={palette.onBrand} />
            {waiting ? <View style={styles.dot} /> : null}
          </Pressable>
        </View>
        <View style={styles.body}>
          <View style={styles.labelRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Switch to ${title === 'Net Balance' ? 'Net Worth' : 'Net Balance'}`}
              hitSlop={10}
              onPress={onSwitch}
              style={styles.switch}
            >
              <ThemedText style={styles.label}>{title}</ThemedText>
              <SwapIcon color={palette.onBrandMuted} size={16} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={hidden ? 'Show balance' : 'Hide balance'}
              hitSlop={10}
              onPress={() => setHidden((h) => !h)}
            >
              <EyeIcon color={palette.onBrandMuted} off={hidden} />
            </Pressable>
          </View>
          <ThemedText accessibilityLabel={hidden ? 'Balance hidden' : undefined} style={styles.amount}>
            {hidden ? 'Rp ••••••' : amount === null ? 'Rp …' : formatRupiah(amount)}
          </ThemedText>
          <View style={styles.changePill}>
            <ThemedText style={[styles.change, { color: up ? UP : DOWN }]}>
              {hidden ? '••••' : change}
            </ThemedText>
            <ThemedText style={styles.changeNote}>compared to last month</ThemedText>
          </View>
        </View>
        {children}
      </View>
    </View>
    </View>
  );
}

const styles = StyleSheet.create({
  /** Carries the drop shadow: the hero itself clips (overflow hidden), which would cut it off. */
  float: {
    width: '100%',
    borderBottomLeftRadius: 36,
    borderBottomRightRadius: 36,
    borderCurve: 'continuous',
    backgroundColor: palette.brand,
    boxShadow: '0 8px 20px rgba(0, 0, 0, 0.22)',
    zIndex: 1,
  },
  hero: {
    width: '100%',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xl,
    borderBottomLeftRadius: 36,
    borderBottomRightRadius: 36,
    borderCurve: 'continuous',
    overflow: 'hidden',
    backgroundColor: palette.brand,
  },
  inner: { width: '100%', maxWidth: maxContentWidth },
  topRow: { alignItems: 'flex-end' },
  bell: {
    width: 46,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.25)',
  },
  dot: { position: 'absolute', top: 10, right: 11, width: 10, height: 10, borderRadius: radius.full, backgroundColor: DOWN },
  body: { alignItems: 'center', gap: spacing.sm, paddingTop: spacing.xs, paddingBottom: spacing.lg },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 38 },
  switch: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  label: { fontFamily: fontFamily.bodyMedium, fontSize: 16, color: palette.onBrandMuted },
  amount: { fontFamily: fontFamily.headingBold, fontSize: 40, lineHeight: 48, letterSpacing: -0.8, color: palette.onBrand, textAlign: 'center' },
  changePill: { alignItems: 'center', gap: 2 },
  change: { fontFamily: fontFamily.bodyMedium, fontSize: 15 },
  changeNote: { fontFamily: fontFamily.body, fontSize: 13, color: palette.onBrandMuted },
});
