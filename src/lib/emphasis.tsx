import type { StyleProp, TextStyle } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { fontFamily } from '@/theme';

export type Part = { text: string; bold: boolean };

/** Solms writes a figure worth noticing between `**`. */
export const parts = (marked: string): Part[] =>
  marked
    .split(/\*\*([^*]+)\*\*/)
    .map((text, i) => ({ text, bold: i % 2 === 1 }))
    .filter((p) => p.text);

const literal = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Unmarked text again, with every one of `figures` in it as a bold part. */
export const emphasized = (text: string, figures: string[]): Part[] =>
  figures.length ? parts(text.replace(new RegExp(figures.map(literal).join('|'), 'g'), '**$&**')) : [{ text, bold: false }];

const bold: TextStyle = { fontFamily: fontFamily.bodyBold };

/** The parts as text inside a text. From the letter `shown` on, they take `rest` instead: still to be typed. */
export function Emphasis({ of, style, shown = Infinity, rest }: { of: Part[]; style: StyleProp<TextStyle>; shown?: number; rest?: StyleProp<TextStyle> }) {
  let before = 0;
  return of.flatMap((p, i) => {
    const at = Math.max(0, Math.min(p.text.length, shown - before));
    before += p.text.length;
    const look = [style, p.bold && bold];
    return [
      <ThemedText key={`${i}a`} style={look}>
        {p.text.slice(0, at)}
      </ThemedText>,
      at < p.text.length ? (
        <ThemedText key={`${i}b`} style={[look, rest]}>
          {p.text.slice(at)}
        </ThemedText>
      ) : null,
    ];
  });
}
