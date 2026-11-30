import type { ColorValue } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';

type IconProps = { color: ColorValue; size?: number };

const base = { fill: 'none', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

export function HomeIcon({ color, size = 24 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M3 10.5 12 3l9 7.5" stroke={color} {...base} />
      <Path d="M5 9.5V20h5v-5.5h4V20h5V9.5" stroke={color} {...base} />
    </Svg>
  );
}

export function UserIcon({ color, size = 24 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx="12" cy="8" r="4" stroke={color} {...base} />
      <Path d="M4 20c0-3.6 3.6-6 8-6s8 2.4 8 6" stroke={color} {...base} />
    </Svg>
  );
}

/** Drawn, not typed: a text "+" sits off centre in a circle. */
export function PlusIcon({ color, size = 24 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M12 4v16M4 12h16" stroke={color} {...base} strokeWidth={2.4} />
    </Svg>
  );
}

export function FilterIcon({ color, size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M4 6h16M7 12h10M10 18h4" stroke={color} {...base} />
    </Svg>
  );
}

export function SwapIcon({ color, size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M4 8h14l-3.5-3.5M20 16H6l3.5 3.5" stroke={color} {...base} />
    </Svg>
  );
}

export function EyeIcon({ color, size = 20, off = false }: IconProps & { off?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" stroke={color} {...base} />
      <Circle cx="12" cy="12" r="3" stroke={color} {...base} />
      {off ? <Path d="M4 4l16 16" stroke={color} {...base} /> : null}
    </Svg>
  );
}

export function ChatIcon({ color, size = 24 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H11l-4.5 4v-4h0A2.5 2.5 0 0 1 4 13.5Z" stroke={color} {...base} />
      <Path d="M8.5 9.5h7M8.5 12.5h4" stroke={color} {...base} />
    </Svg>
  );
}

export function WalletIcon({ color, size = 24 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H17a2 2 0 0 1 2 2v1" stroke={color} {...base} />
      <Path d="M4 7.5v9A2.5 2.5 0 0 0 6.5 19h11a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2h-11A2.5 2.5 0 0 1 4 7.5Z" stroke={color} {...base} />
      <Circle cx="15.5" cy="13.5" r="1.1" fill={color} stroke="none" />
    </Svg>
  );
}

export function ReceiptIcon({ color, size = 24 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M6 3.5h12v17l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5-2 1.5Z" stroke={color} {...base} />
      <Path d="M9 8.5h6M9 12.5h6" stroke={color} {...base} />
    </Svg>
  );
}

export function GearIcon({ color, size = 24 }: IconProps) {
  const ticks = Array.from({ length: 8 }, (_, i) => (i * Math.PI) / 4);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx="12" cy="12" r="3" stroke={color} {...base} />
      <Circle cx="12" cy="12" r="6.8" stroke={color} {...base} />
      {ticks.map((a) => (
        <Line
          key={a}
          x1={12 + Math.cos(a) * 6.8}
          y1={12 + Math.sin(a) * 6.8}
          x2={12 + Math.cos(a) * 9.4}
          y2={12 + Math.sin(a) * 9.4}
          stroke={color}
          {...base}
          strokeWidth={2.6}
        />
      ))}
    </Svg>
  );
}

export function BellIcon({ color, size = 22 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M6 16.5V11a6 6 0 1 1 12 0v5.5l1.5 2h-15Z" stroke={color} {...base} />
      <Path d="M10 21a2.2 2.2 0 0 0 4 0" stroke={color} {...base} />
    </Svg>
  );
}

export function ChevronIcon({ color, size = 20, direction }: IconProps & { direction: 'left' | 'right' | 'down' }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={direction === 'left' ? 'M15 5 8 12l7 7' : direction === 'down' ? 'M5 9l7 7 7-7' : 'M9 5l7 7-7 7'} stroke={color} {...base} />
    </Svg>
  );
}
