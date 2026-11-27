import type { ColorValue } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import type { HOUSEHOLD_MENU } from '@/lib/householdMenu';

export type MenuIconKey = (typeof HOUSEHOLD_MENU)[number]['key'];

const base = { fill: 'none', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

const PATHS: Record<MenuIconKey, string[]> = {
  // Two arrows going round.
  recurring: ['M4 11V9.5A3.5 3.5 0 0 1 7.5 6H19M16 3l3 3-3 3', 'M20 13v1.5a3.5 3.5 0 0 1-3.5 3.5H5M8 21l-3-3 3-3'],
  // A bank.
  loans: ['M3.5 9 12 4l8.500 5Z', 'M6 12v5M10 12v5M14 12v5M18 12v5M3.500 20h17'],
  // Money going one way and coming back.
  'lend-borrow': ['M4 8h14M15 4.500 18.500 8 15 11.500', 'M20 16H6M9 12.500 5.500 16 9 19.500'],
  'cc-bills': ['M5 5.500h14A1.500 1.500 0 0 1 20.500 7v10a1.500 1.500 0 0 1-1.500 1.500H5A1.500 1.500 0 0 1 3.500 17V7A1.500 1.500 0 0 1 5 5.500Z', 'M3.500 10h17M7 15h4'],
  // A pie with a slice taken out.
  budgets: ['M11 4.500a8 8 0 1 0 8.500 8.500H11Z', 'M14.500 3.500V9.500h6a6.500 6.500 0 0 0-6-6Z'],
  categories: ['M4 4h6.500v6.500H4ZM13.500 4H20v6.500h-6.500ZM4 13.500h6.500V20H4ZM13.500 13.500H20V20h-6.500Z'],
  members: ['M9 5.300a3.200 3.200 0 1 0 0 6.400 3.200 3.200 0 0 0 0-6.400Z', 'M3 19.500c0-3 2.700-5 6-5s6 2 6 5', 'M15.500 5.600a3 3 0 0 1 0 5.800M17.500 14.800c2 .6 3.500 2.200 3.500 4.700'],
};

export function MenuIcon({ name, color, size = 20 }: { name: MenuIconKey; color: ColorValue; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {PATHS[name].map((d) => (
        <Path key={d} d={d} stroke={color} {...base} />
      ))}
    </Svg>
  );
}
