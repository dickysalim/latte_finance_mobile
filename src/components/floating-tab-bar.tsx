import type { Tabs } from 'expo-router';
import type { ComponentProps, ReactElement } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { useTyping } from '@/lib/useTyping';
import { fontFamily, maxContentWidth, palette, spacing, stickyBottom } from '@/theme';
import { ChatIcon, GearIcon, HomeIcon, ReceiptIcon, WalletIcon } from './icons';
import { ThemedText } from './themed-text';

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

const items: Record<string, { label: string; icon: (color: string) => ReactElement; featured?: boolean }> = {
  index: { label: 'Home', icon: (c) => <HomeIcon color={c} /> },
  transactions: { label: 'Txns', icon: (c) => <ReceiptIcon color={c} /> },
  solms: { label: 'Solms', icon: (c) => <ChatIcon color={c} />, featured: true },
  accounts: { label: 'Accounts', icon: (c) => <WalletIcon color={c} /> },
  config: { label: 'Config', icon: (c) => <GearIcon color={c} /> },
};

/**
 * The bar of the signed-in app: a white rounded square that floats above the bottom edge,
 * five equal items, the active one on a soft espresso tile. The centre item (Solms) is featured:
 * its icon and label sit inside a raised espresso circle. It is hidden while the keyboard is up.
 */
export function FloatingTabBar({ state, emitter, navigateToTab, insets }: TabBarProps) {
  const bottom = Math.max(insets.bottom, stickyBottom);
  const typing = useTyping();

  function open(key: string, focused: boolean) {
    const event = emitter.emit({ type: 'tabPress', target: key, canPreventDefault: true });
    if (!focused && !event.defaultPrevented) navigateToTab(key);
  }

  if (typing) return null;

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom }]}>
      <View style={styles.bar}>
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const item = items[route.name];
          if (!item) return null;
          const color = palette.textHeading;
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityLabel={item.label}
              accessibilityState={{ selected: focused }}
              onPress={() => open(route.key, focused)}
              style={styles.slot}
            >
              {item.featured ? (
                <View style={styles.circle}>
                  {item.icon(palette.onBrand)}
                  <ThemedText style={[styles.label, { color: palette.onBrand }]}>{item.label}</ThemedText>
                </View>
              ) : (
                <View style={[styles.tile, focused && styles.tileActive]}>
                  {item.icon(color)}
                  <ThemedText style={[styles.label, styles.small, { color }]}>{item.label}</ThemedText>
                </View>
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** Space the page leaves under its content so nothing hides behind the bar. */
export const TAB_BAR_ROOM = 132;

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center', paddingHorizontal: spacing.md },
  bar: {
    width: '100%',
    maxWidth: maxContentWidth,
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.xs,
    borderRadius: 28,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: palette.appBorder,
    backgroundColor: palette.surface,
    ...(Platform.OS === 'web'
      ? { boxShadow: `0 10px 30px ${palette.brandShadow}, 0 2px 6px rgba(55, 31, 26, 0.06)` }
      : { shadowColor: palette.brand, shadowOpacity: 0.16, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 8 }),
  },
  slot: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  tile: {
    minWidth: 62,
    alignItems: 'center',
    gap: 2,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    borderRadius: 26,
    borderCurve: 'continuous',
  },
  tileActive: { backgroundColor: palette.brandTint },
  // The negative margins lift the circle above the bar without making the bar taller.
  circle: {
    width: 68,
    height: 68,
    marginTop: -24,
    marginBottom: -2,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 34,
    borderWidth: 4,
    borderColor: palette.surface,
    backgroundColor: palette.brand,
    boxShadow: '0 6px 14px rgba(55, 31, 26, 0.35)',
  },
  label: { fontFamily: fontFamily.bodySemiBold, fontSize: 11, lineHeight: 14 },
  // Every label but Solms.
  small: { fontSize: 9.5 },
});
