import { useLayoutEffect, useRef, useState } from 'react';
import { Animated, Easing, type LayoutChangeEvent, type ViewInstance } from 'react-native';

import { motion } from '@/theme';
import { reducedMotion } from './motion';
import { nativeDriver } from './nativeDriver';
import { web } from './webMotion';

/** A very tall item would otherwise cross the whole screen in the same short time. */
const FARTHEST = 240;

/**
 * For a stack held at the bottom, as in a chat: when `count` goes up, the newest item comes in from below and
 * the others slide up with it. Anything else that changes the height (older items added above) moves nothing.
 * The stack must scroll to its end without animating, and its parent must clip it.
 */
export function useRise(count: number) {
  const ref = useRef<ViewInstance>(null);
  const [offset] = useState(() => new Animated.Value(0));
  const seen = useRef({ count, height: 0 });

  // Web: the browser moves things, and this runs before the new item is painted in its place.
  useLayoutEffect(() => {
    const node = ref.current as unknown as HTMLElement | null;
    if (!web || !node?.animate) return;
    const added = count > seen.current.count;
    const grown = Math.max(0, node.offsetHeight - seen.current.height);
    seen.current = { count, height: node.offsetHeight };
    const newest = node.lastElementChild as HTMLElement | null;
    if (!added || !newest || reducedMotion()) return;
    const scroller = node.parentElement?.parentElement;
    if (scroller) scroller.scrollTop = scroller.scrollHeight;
    const slide = (item: HTMLElement, from: number) =>
      item.animate([{ transform: `translateY(${from}px)` }, { transform: 'translateY(0)' }], { duration: motion.base, easing: 'cubic-bezier(0.33, 1, 0.68, 1)' });
    slide(node, Math.min(grown, FARTHEST));
    // A reply takes the place of the "…" bubble, so the stack hardly grows: the bubble still has to come in.
    if (newest.offsetHeight > grown) slide(newest, newest.offsetHeight - grown);
  });

  const onLayout = (e: LayoutChangeEvent) => {
    if (web) return;
    const { height } = e.nativeEvent.layout;
    const added = count > seen.current.count;
    const grown = height - seen.current.height;
    seen.current = { count, height };
    if (!added || grown <= 0 || reducedMotion()) return;
    offset.setValue(Math.min(grown, FARTHEST));
    Animated.timing(offset, { toValue: 0, duration: motion.base, easing: Easing.out(Easing.cubic), useNativeDriver: nativeDriver }).start();
  };

  return { ref, onLayout, style: web ? undefined : { transform: [{ translateY: offset }] } };
}
