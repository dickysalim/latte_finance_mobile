import { StyleSheet } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';

const W = 400;
const H = 300;

/** The backdrop's colour at the top middle, for what has to continue it in one solid colour. */
export const HERO_TOP = '#533328';

/** Same specks every render: a small seeded generator, so the texture never shimmers. */
function specks(count: number) {
  let seed = 7;
  const next = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  return Array.from({ length: count }, (_, i) => ({
    key: i,
    cx: next() * W,
    cy: next() * H,
    r: 0.3 + next() * 0.9,
    light: next() > 0.35,
    opacity: 0.04 + next() * 0.08,
  }));
}
const SPECKS = specks(320);

/** Espresso backdrop for the Home hero: gradient, faint glow, haze and grain. */
export function HeroBackdrop() {
  return (
    <Svg
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      width="100%"
      height="100%"
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMid slice"
    >
      <Defs>
        <LinearGradient id="base" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#6A4334" />
          <Stop offset="0.45" stopColor="#3F241D" />
          <Stop offset="1" stopColor="#1E0F0B" />
        </LinearGradient>
        <RadialGradient id="glow" cx="0.82" cy="0.05" rx="0.7" ry="0.8">
          <Stop offset="0" stopColor="#F3DCC0" stopOpacity="0.20" />
          <Stop offset="0.5" stopColor="#D9A877" stopOpacity="0.07" />
          <Stop offset="1" stopColor="#D9A877" stopOpacity="0" />
        </RadialGradient>
        <RadialGradient id="haze" cx="0.12" cy="1" rx="0.75" ry="0.65">
          <Stop offset="0" stopColor="#DFBF9F" stopOpacity="0.09" />
          <Stop offset="1" stopColor="#DFBF9F" stopOpacity="0" />
        </RadialGradient>
        <LinearGradient id="veil" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.04" />
          <Stop offset="0.5" stopColor="#FFFFFF" stopOpacity="0" />
          <Stop offset="1" stopColor="#000000" stopOpacity="0.12" />
        </LinearGradient>
      </Defs>

      <Rect x="0" y="0" width={W} height={H} fill="url(#base)" />
      <Rect x="0" y="0" width={W} height={H} fill="url(#glow)" />

      <Rect x="0" y="0" width={W} height={H} fill="url(#haze)" />
      <Rect x="0" y="0" width={W} height={H} fill="url(#veil)" />

      {SPECKS.map((s) => (
        <Circle key={s.key} cx={s.cx} cy={s.cy} r={s.r} fill={s.light ? '#F8EBDD' : '#000000'} opacity={s.opacity} />
      ))}
    </Svg>
  );
}
