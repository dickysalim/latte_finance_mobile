import type { ColorValue } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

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

/** Drawn, not typed: a text "+" sits off centre in a circle. */
export function PlusIcon({ color, size = 24 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M12 4v16M4 12h16" stroke={color} {...base} strokeWidth={2.4} />
    </Svg>
  );
}

/** A paper plane. */
export function SendIcon({ color, size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M21 3 10 14M21 3l-7 18-4-7-7-4Z" stroke={color} {...base} />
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
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx="12" cy="12" r="3" stroke={color} {...base} />
      <Path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" stroke={color} {...base} />
    </Svg>
  );
}

/** A bar chart, for Report. */
export function ReportIcon({ color, size = 24 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M4 4v14a2 2 0 0 0 2 2h14M8.5 15.5v-4M13 15.5v-8M17.5 15.5v-6" stroke={color} {...base} />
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

/** A turning arrow. */
export function RefreshIcon({ color, size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M20 12a8 8 0 1 1-2.4-5.7M20 3.5V8h-4.5" stroke={color} {...base} />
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

export function SoundIcon({ color, size = 20, off = false }: IconProps & { off?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M4 9.5h3.5L13 5v14l-5.5-4.5H4Z" stroke={color} {...base} />
      <Path d={off ? 'M16.5 9.5l5 5M21.5 9.5l-5 5' : 'M16.5 9a4.5 4.5 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11'} stroke={color} {...base} />
    </Svg>
  );
}
