import type { Tabs } from 'expo-router';
import { useEffect, useState, type ComponentProps, type ReactElement } from 'react';
import { Animated, Platform, Pressable, StyleSheet, View } from 'react-native';
import Reanimated from 'react-native-reanimated';

import { selectionFeel } from '@/lib/haptics';
import { timed, transition } from '@/lib/motion';
import { nativeDriver } from '@/lib/nativeDriver';
import { slideToTab } from '@/lib/pageTransitions';
import { useTyping } from '@/lib/useTyping';
import { cssTransition, web } from '@/lib/webMotion';
import { fontFamily, maxContentWidth, motion, palette, spacing, stickyBottom } from '@/theme';
import { ChatIcon, GearIcon, HomeIcon, ReportIcon, WalletIcon } from './icons';
import { ThemedText } from './themed-text';

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

const items: Record<string, { label: string; icon: (color: string) => ReactElement; featured?: boolean }> = {
  index: { label: 'Home', icon: (c) => <HomeIcon color={c} size={22} /> },
  accounts: { label: 'Accounts', icon: (c) => <WalletIcon color={c} size={22} /> },
  solms: { label: 'Solms', icon: (c) => <ChatIcon color={c} size={22} />, featured: true },
  report: { label: 'Report', icon: (c) => <ReportIcon color={c} size={22} /> },
  config: { label: 'Config', icon: (c) => <GearIcon color={c} size={22} /> },
};

/**
 * The bar of the signed-in app: a white rounded square that floats above the bottom edge,
 * five equal items, the active one on a soft espresso tile. The centre item (Solms) is featured:
 * its icon and label sit inside a raised espresso circle. The tile slides to the tab picked. While the keyboard
 * is up the bar slides out of the way.
 */
export function FloatingTabBar({ state, emitter, navigateToTab, insets }: TabBarProps) {
  const bottom = Math.max(insets.bottom, stickyBottom);
  const typing = useTyping();
  const [away] = useState(() => new Animated.Value(0));
  const [gone, setGone] = useState(false);
  if (!typing && gone) setGone(false);
  const [width, setWidth] = useState(0);
  const count = state.routes.filter((r) => items[r.name]).length;
  // Inside the 1px border and the padding, shared equally.
  const slot = width ? (width - 2 - spacing.xs * 2) / count : 0;
  const [at] = useState(() => new Animated.Value(state.index));
  const featured = !!items[state.routes[state.index]!.name]?.featured;

  useEffect(() => {
    if (web) {
      const done = typing ? setTimeout(() => setGone(true), motion.quick) : undefined;
      return () => clearTimeout(done);
    }
    const run = Animated.timing(away, { toValue: typing ? 1 : 0, duration: timed(motion.quick), useNativeDriver: nativeDriver });
    run.start(({ finished }) => finished && typing && setGone(true));
    return () => run.stop();
  }, [typing, away]);

  useEffect(() => {
    if (!web) Animated.timing(at, { toValue: state.index, duration: timed(220), useNativeDriver: nativeDriver }).start();
  }, [state.index, at]);

  function open(key: string, name: string, focused: boolean) {
    const event = emitter.emit({ type: 'tabPress', target: key, canPreventDefault: true });
    if (!focused) selectionFeel();
    if (!focused && !event.defaultPrevented) slideToTab(name === 'index' ? '/' : `/${name}`, () => navigateToTab(key));
  }

  if (typing && gone) return null;

  const hidden = bottom + TAB_BAR_ROOM;
  const first = spacing.xs + (slot - TILE) / 2;
  const drop = web
    ? [cssTransition(motion.quick), { transform: [{ translateY: typing ? hidden : 0 }] }]
    : { transform: [{ translateY: away.interpolate({ inputRange: [0, 1], outputRange: [0, hidden] }) }] };
  const tile = web
    ? [transition(['transform'], 220), { transform: [{ translateX: first + state.index * slot }] }]
    : { transform: [{ translateX: Animated.add(first, Animated.multiply(at, slot)) }] };
  return (
    <Animated.View
      pointerEvents={typing ? 'none' : 'box-none'}
      style={[styles.wrap, { bottom }, drop]}
      // Lets a tab slide keep the bar still (web).
      {...(web ? { dataSet: { vt: 'navbar' } } : null)}
    >
      <View style={styles.bar} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {slot ? (
          // Behind the items. The Solms circle is its own mark, so the tile fades out under it.
          <Animated.View pointerEvents="none" style={[styles.slider, tile]}>
            <Reanimated.View style={[styles.fill, transition(['opacity'], 150), featured && styles.sliderOff]} />
          </Animated.View>
        ) : null}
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
              onPress={() => open(route.key, route.name, focused)}
              style={({ pressed }) => [styles.slot, pressed && styles.pressed]}
            >
              {item.featured ? (
                <View style={styles.circle}>
                  {item.icon(palette.onBrand)}
                  <ThemedText style={[styles.label, { color: palette.onBrand }]}>{item.label}</ThemedText>
                </View>
              ) : (
                <View style={[styles.tile, focused && !slot && styles.tileActive]}>
                  {item.icon(color)}
                  <ThemedText style={[styles.label, styles.small, { color }]}>{item.label}</ThemedText>
                </View>
              )}
            </Pressable>
          );
        })}
      </View>
    </Animated.View>
  );
}

const TILE = 62;
const TILE_HIGH = 50;

/** Space the page leaves under its content so nothing hides behind the bar. */
export const TAB_BAR_ROOM = 132;

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center', paddingHorizontal: spacing.md },
  bar: {
    width: '100%',
    maxWidth: maxContentWidth,
    flexDirection: 'row',
    alignItems: 'center',
    height: 66,
    paddingHorizontal: spacing.xs,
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
    minWidth: TILE,
    alignItems: 'center',
    gap: 2,
    height: TILE_HIGH,
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
    borderRadius: 22,
    borderCurve: 'continuous',
  },
  tileActive: { backgroundColor: palette.brandTint },
  slider: { position: 'absolute', left: 0, top: 7, width: TILE, height: TILE_HIGH },
  fill: { flex: 1, borderRadius: 22, borderCurve: 'continuous', backgroundColor: palette.brandTint },
  sliderOff: { opacity: 0 },
  pressed: { transform: [{ scale: 0.94 }] },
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
