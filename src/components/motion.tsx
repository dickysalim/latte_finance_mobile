import { Component, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Pressable, StyleSheet, View, type PressableProps, type PressableStateCallbackType, type StyleProp, type ViewInstance, type ViewStyle } from 'react-native';
import Reanimated from 'react-native-reanimated';

import { cssCurve, easing, reducedMotion, transition, type Curve } from '@/lib/motion';
import { nativeDriver } from '@/lib/nativeDriver';
import { web } from '@/lib/webMotion';

type From = { x?: number; y?: number; turn?: number; /** Starts unseen unless false. */ fade?: boolean };

const at = ({ x = 0, y = 0, turn = 0 }: From) => `translate(${x}px, ${y}px) rotate(${turn}deg)`;

type EnterProps = {
  /** Comes in again whenever this changes. */
  on?: string | number;
  /** Also when first drawn. */
  first?: boolean;
  from: From;
  ms: number;
  delay?: number;
  curve?: Curve;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};

/** What it holds comes into place from `from`. */
export function Enter({ on = '', first, from, ms, delay = 0, curve = 'quiet', style, children }: EnterProps) {
  const [value] = useState(() => new Animated.Value(first && !reducedMotion() ? 0 : 1));
  const view = useRef<ViewInstance>(null);
  const seen = useRef<string | number | undefined>(first ? undefined : on);
  const [start, setStart] = useState({ on, from });
  // The side it comes from is the one asked for at the change.
  if (start.on !== on) setStart({ on, from });
  const how = useRef({ ms, delay, curve });
  useLayoutEffect(() => {
    how.current = { ms, delay, curve };
  });
  // Before the paint, so the new content is never seen in place first.
  useLayoutEffect(() => {
    if (seen.current === start.on) return;
    seen.current = start.on;
    if (reducedMotion()) {
      value.setValue(1);
      return;
    }
    const { ms: duration, delay: wait, curve: shape } = how.current;
    if (web) {
      const run = (view.current as unknown as HTMLElement | null)?.animate?.(
        [{ opacity: start.from.fade === false ? 1 : 0, transform: at(start.from) }, { opacity: 1, transform: at({}) }],
        { duration, delay: wait, easing: cssCurve(shape), fill: 'backwards' },
      );
      return () => {
        run?.cancel();
        seen.current = undefined;
      };
    }
    value.setValue(0);
    const run = Animated.timing(value, { toValue: 1, duration, delay: wait, easing: easing(shape), useNativeDriver: nativeDriver });
    run.start();
    return () => {
      run.stop();
      value.setValue(1);
    };
  }, [start, value]);
  const { x = 0, y = 0, turn = 0, fade = true } = start.from;
  const moving = web
    ? null
    : {
        opacity: fade ? value : 1,
        transform: [
          { translateX: value.interpolate({ inputRange: [0, 1], outputRange: [x, 0] }) },
          { translateY: value.interpolate({ inputRange: [0, 1], outputRange: [y, 0] }) },
          { rotate: value.interpolate({ inputRange: [0, 1], outputRange: [`${turn}deg`, '0deg'] }) },
        ],
      };
  return (
    <Animated.View ref={view as never} style={[style, moving]}>
      {children}
    </Animated.View>
  );
}

type SwapProps = {
  id: string;
  /** 1 for a later one, which comes from the right; -1 for an earlier one; 0 to cross-fade in place. */
  side: 1 | -1 | 0;
  far?: number;
  out: number;
  in: number;
  delay: number;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};

/**
 * When `id` changes, the old content leaves as the new one comes. The old one is a picture of what was on screen,
 * which only the web can take; elsewhere only the new one is seen coming.
 */
export class Swap extends Component<SwapProps> {
  private view: ViewInstance | null = null;
  private value = new Animated.Value(1);

  getSnapshotBeforeUpdate(before: SwapProps): HTMLElement | null {
    if (!web || before.id === this.props.id || reducedMotion()) return null;
    const node = this.view as unknown as HTMLElement | null;
    return (node?.lastElementChild?.cloneNode(true) as HTMLElement | undefined) ?? null;
  }

  componentDidUpdate(before: SwapProps, _: unknown, old: HTMLElement | null) {
    if (before.id === this.props.id || reducedMotion()) return;
    const { side, far = 0, out, delay } = this.props;
    const duration = this.props.in;
    if (web) {
      const node = this.view as unknown as HTMLElement | null;
      const fresh = node?.lastElementChild as HTMLElement | null;
      if (!node || !fresh?.animate) return;
      if (old) {
        Object.assign(old.style, { position: 'absolute', left: '0', right: '0', top: '0', pointerEvents: 'none' });
        old.setAttribute('aria-hidden', 'true');
        node.insertBefore(old, fresh);
        const leaving = old.animate([{ opacity: 1, transform: 'translateX(0)' }, { opacity: 0, transform: `translateX(${-side * far}px)` }], { duration: out, easing: cssCurve('quiet'), fill: 'forwards' });
        leaving.onfinish = () => old.remove();
      }
      fresh.animate([{ opacity: 0, transform: `translateX(${side * far}px)` }, { opacity: 1, transform: 'translateX(0)' }], { duration, delay, easing: cssCurve('quiet'), fill: 'backwards' });
      return;
    }
    this.value.setValue(0);
    Animated.timing(this.value, { toValue: 1, duration, delay, easing: easing('quiet'), useNativeDriver: nativeDriver }).start();
  }

  render() {
    const { side, far = 0, style, children } = this.props;
    const moving = web ? null : { opacity: this.value, transform: [{ translateX: this.value.interpolate({ inputRange: [0, 1], outputRange: [side * far, 0] }) }] };
    return (
      <View
        ref={(view) => {
          this.view = view;
        }}
        style={style}
      >
        <Animated.View style={moving}>{children}</Animated.View>
      </View>
    );
  }
}

/** Turns its arrow over as something opens. */
export function Turn({ open, by = 180, ms = 140, children }: { open: boolean; by?: number; ms?: number; children: ReactNode }) {
  return <Reanimated.View style={[transition(['transform'], ms), { transform: [{ rotate: open ? `${by}deg` : '0deg' }] }]}>{children}</Reanimated.View>;
}

/** The mark under a row of choices: it glides to `x`. */
export function Glide({ x, ms, style }: { x: number; ms: number; style: StyleProp<ViewStyle> }) {
  return <Reanimated.View style={[style, styles.untouched, transition(['transform'], ms), { transform: [{ translateX: x }] }]} />;
}

const SINKS = { button: 0.98, card: 0.99, row: 1 } as const;
const Sinking = Reanimated.createAnimatedComponent(Pressable);

/** Down fast, back a little slower; a row's tint takes longest to leave. */
const felt = (kind: keyof typeof SINKS, down: boolean) => [
  transition(['transform', 'backgroundColor', 'opacity'], down ? 100 : kind === 'row' ? 220 : 140),
  SINKS[kind] === 1 ? null : { transform: [{ scale: down ? SINKS[kind] : 1 }] },
];

type PressProps = PressableProps & { feel?: keyof typeof SINKS };

/** A Pressable that answers a touch smoothly: buttons and cards give way, wide rows only tint (by their own style). */
export function Press({ feel = 'button', style, onPressIn, onPressOut, ...rest }: PressProps) {
  const [down, setDown] = useState(false);
  if (web) return <Pressable {...rest} onPressIn={onPressIn} onPressOut={onPressOut} style={(state) => [typeof style === 'function' ? style(state) : style, felt(feel, state.pressed)]} />;
  return (
    <Sinking
      {...rest}
      onPressIn={(e) => {
        setDown(true);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        setDown(false);
        onPressOut?.(e);
      }}
      style={[typeof style === 'function' ? style({ pressed: down } as PressableStateCallbackType) : style, felt(feel, down)] as never}
    />
  );
}

/**
 * Rows that have just left a list, kept a moment so they can be seen folding away. Returns every row to draw, and
 * whether each is on its way out.
 */
export function useLeaving<T extends { id: string }>(list: T[], ms: number): { item: T; leaving: boolean }[] {
  const [kept, setKept] = useState({ list, gone: [] as { item: T; at: number }[] });
  if (kept.list !== list) {
    const here = new Set(list.map((i) => i.id));
    const left = reducedMotion() ? [] : kept.list.flatMap((item, i) => (here.has(item.id) ? [] : [{ item, at: i }]));
    setKept({ list, gone: left });
  }
  useEffect(() => {
    if (!kept.gone.length) return;
    const done = setTimeout(() => setKept((now) => ({ ...now, gone: [] })), ms);
    return () => clearTimeout(done);
  }, [kept.gone, ms]);
  const rows = list.map((item) => ({ item, leaving: false }));
  for (const { item, at: place } of kept.gone) rows.splice(place, 0, { item, leaving: true });
  return rows;
}

const styles = StyleSheet.create({ untouched: { pointerEvents: 'none' } });
