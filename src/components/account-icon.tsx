import type { ColorValue } from 'react-native';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';

import type { AccountIconKey } from '@/lib/accountIcons';
import { WalletIcon } from './icons';

const base = { fill: 'none', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

/** Icons that are plain strokes, so each is only its paths. */
const PATHS: Partial<Record<AccountIconKey, string[]>> = {
  piggy: ['M5 11c0-3.3 3.100-5.500 7-5.500 1.200 0 2.300.2 3.300.6L18.500 4.500v3.200c.8.8 1.300 1.700 1.500 2.800H21.500v4h-2c-.5 1-1.300 1.800-2.300 2.400V20h-3v-1.700h-4V20h-3v-3.300C5.800 15.400 5 13.400 5 11Z', 'M10 8.500h4M16 11h.01M5 11.500c-1.500 0-2.500-.8-2.500-2'],
  safe: ['M5 4h14a1.500 1.500 0 0 1 1.500 1.500v12A1.500 1.500 0 0 1 19 19H5a1.500 1.500 0 0 1-1.500-1.500v-12A1.500 1.500 0 0 1 5 4Z', 'M12 8.500a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM12 8.500v3M7 19v2M17 19v2'],
  phone: ['M8 2.500h8A1.500 1.500 0 0 1 17.500 4v16a1.500 1.500 0 0 1-1.500 1.500H8A1.500 1.500 0 0 1 6.500 20V4A1.500 1.500 0 0 1 8 2.500Z', 'M11 18.500h2M9.500 8h5v5h-5Z'],
  chart: ['M4 4v16h16', 'M7.500 15.500 11 11.500l3 2.500 5-6.500M15.500 7.500H19V11'],
  gold: ['M8.500 6h7l2 5.500h-11Z', 'M4 13h6l1.500 5.500h-9ZM14 13h6l1.500 5.500h-9Z'],
  shield: ['M12 3 4.500 6v5.500c0 4.500 3.100 8 7.500 9.500 4.400-1.500 7.500-5 7.500-9.500V6Z', 'M8.500 12l2.500 2.500 4.500-5'],
  house: ['M3 11 12 3.500l9 7.500', 'M5.500 9.500V20h13V9.500M10 20v-5.500h4V20'],
  car: ['M4 16v-4l2-5.500h12l2 5.500v4ZM4 12h16', 'M6.500 16v2.500M17.500 16v2.500M7 14h1.500M15.500 14H17'],
  plane: ['M10.500 4.500a1.500 1.500 0 0 1 3 0V9l7.500 4.500v2l-7.500-2.300v4.600l2.5 1.900V21l-4-1.200L8 21v-1.300l2.500-1.900v-4.600L3 15.500v-2L10.500 9Z'],
  education: ['M2.500 9 12 4.500 21.500 9 12 13.500Z', 'M6.500 11v5c1.500 1.600 3.400 2.500 5.500 2.500s4-.9 5.500-2.500v-5M21.500 9v6'],
  briefcase: ['M5 7.500h14A1.500 1.500 0 0 1 20.500 9v9.500A1.500 1.500 0 0 1 19 20H5a1.500 1.500 0 0 1-1.500-1.500V9A1.500 1.500 0 0 1 5 7.500Z', 'M8.500 7.500V5.500A1.500 1.500 0 0 1 10 4h4a1.500 1.500 0 0 1 1.500 1.500v2M3.500 12.500h17'],
  gift: ['M4 8.500h16V12H4ZM5.500 12v8h13v-8M12 8.500V20', 'M12 8.500C10 8.500 7.500 7.800 7.500 6s2.800-2.300 4.500 2.500C13.700 3.700 16.500 4.200 16.500 6s-2.500 2.500-4.500 2.500'],
  cart: ['M2.500 4h3l2.500 11h10l2.500-8H6.300', 'M9.500 19.500h.01M17 19.500h.01'],
};

export function AccountIcon({ name, color, size = 24 }: { name: AccountIconKey; color: ColorValue; size?: number }) {
  if (name === 'wallet') return <WalletIcon color={color} size={size} />;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {PATHS[name] ? (
        PATHS[name].map((d) => <Path key={d} d={d} stroke={color} {...base} />)
      ) : name === 'cash' ? (
        <>
          <Rect x="2.5" y="6" width="19" height="12" rx="2" stroke={color} {...base} />
          <Circle cx="12" cy="12" r="2.8" stroke={color} {...base} />
          <Path d="M5.5 9.5v5M18.5 9.5v5" stroke={color} {...base} />
        </>
      ) : name === 'card' ? (
        <>
          <Rect x="2.5" y="5" width="19" height="14" rx="2.5" stroke={color} {...base} />
          <Path d="M2.5 10h19M6 15h4" stroke={color} {...base} />
        </>
      ) : name === 'coins' ? (
        <>
          <Ellipse cx="9" cy="6.5" rx="5.5" ry="2.5" stroke={color} {...base} />
          <Path d="M3.5 6.5v4c0 1.4 2.500 2.500 5.500 2.500M14.500 6.500v3" stroke={color} {...base} />
          <Ellipse cx="15" cy="13" rx="5.5" ry="2.5" stroke={color} {...base} />
          <Path d="M9.500 13v4.500c0 1.4 2.500 2.500 5.500 2.500s5.500-1.100 5.500-2.500V13" stroke={color} {...base} />
        </>
      ) : name === 'money_bag' ? (
        <>
          <Path d="M9 7 7.500 3.500h9L15 7" stroke={color} {...base} />
          <Path d="M9 7h6c3.500 2.500 5.500 6 5.500 9 0 3-2.500 4.500-8.500 4.500S3.500 19 3.500 16c0-3 2-6.500 5.500-9Z" stroke={color} {...base} />
          <Path d="M14 11.500c-.4-.7-1.100-1-2-1-1.200 0-2 .6-2 1.500 0 2.100 4 1 4 3 0 .9-.8 1.500-2 1.500-.9 0-1.600-.3-2-1M12 9.500v8" stroke={color} {...base} strokeWidth={1.5} />
        </>
      ) : name === 'dollar' ? (
        <Path d="M16.500 7c-.8-1.500-2.4-2.200-4.500-2.200-2.600 0-4.300 1.300-4.300 3.300 0 4.600 9 2.400 9 7.300 0 2.100-1.900 3.600-4.700 3.600-2.200 0-3.900-.9-4.700-2.500M12 2.500v19" stroke={color} {...base} />
      ) : (
        <>
          <Path d="M3 9.500 12 4l9 5.500Z" stroke={color} {...base} />
          <Path d="M5.500 12v5.500M10 12v5.500M14 12v5.500M18.500 12v5.500M3 20.500h18" stroke={color} {...base} />
        </>
      )}
    </Svg>
  );
}
