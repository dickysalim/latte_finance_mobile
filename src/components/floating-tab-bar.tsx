import type { Tabs } from 'expo-router';
import type { ComponentProps, ReactElement } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { fontFamily, maxContentWidth, palette, spacing } from '@/theme';
import { ChatIcon, GearIcon, HomeIcon, HouseholdIcon, WalletIcon } from './icons';
import { ThemedText } from './themed-text';

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

const items: Record<string, { label: string; icon: (color: string) => ReactElement }> = {
  index: { label: 'Home', icon: (c) => <HomeIcon color={c} /> },
  solms: { label: 'Solms', icon: (c) => <ChatIcon color={c} /> },
  accounts: { label: 'Accounts', icon: (c) => <WalletIcon color={c} /> },
  household: { label: 'Household', icon: (c) => <HouseholdIcon color={c} /> },
  config: { label: 'Config', icon: (c) => <GearIcon color={c} /> },
};

/**
 * The bar of the signed-in app: a white rounded square that floats above the bottom edge,
 * five equal items, the active one on a soft chocolate tile.
 */
export function FloatingTabBar({ state, emitter, navigateToTab, insets }: TabBarProps) {
  const bottom = Math.max(insets.bottom, spacing.sm) + spacing.sm;

  function open(key: string, focused: boolean) {
    const event = emitter.emit({ type: 'tabPress', target: key, canPreventDefault: true });
    if (!focused && !event.defaultPrevented) navigateToTab(key);
  }

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom }]}>
      <View style={styles.bar}>
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const item = items[route.name];
          if (!item) return null;
          const color = focused ? palette.brand : palette.textHint;
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityLabel={item.label}
              accessibilityState={{ selected: focused }}
              onPress={() => open(route.key, focused)}
              style={styles.slot}
            >
              <View style={[styles.tile, focused && styles.tileActive]}>
                {item.icon(color)}
                <ThemedText style={[styles.label, { color }]}>{item.label}</ThemedText>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** Space the page leaves under its content so nothing hides behind the bar. */
export const TAB_BAR_ROOM = 100;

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
      ? { boxShadow: `0 10px 30px ${palette.brandShadow}, 0 2px 6px rgba(42, 27, 18, 0.06)` }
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
  label: { fontFamily: fontFamily.bodySemiBold, fontSize: 11, lineHeight: 14 },
});
