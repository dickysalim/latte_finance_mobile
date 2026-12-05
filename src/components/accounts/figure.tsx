import { useState } from 'react';
import { Pressable, type StyleProp, type TextStyle } from 'react-native';

import { compactRupiah, formatRupiah, LONG_FIGURE } from '@/lib/money';
import { ThemedText } from '../themed-text';

/** A headline figure. From 100M it is shortened, and a tap shows every digit. */
export function Figure({ amount, style }: { amount: number; style: StyleProp<TextStyle> }) {
  const [full, setFull] = useState(false);
  const long = Math.abs(amount) >= LONG_FIGURE;
  const text = (
    <ThemedText style={style} numberOfLines={1} adjustsFontSizeToFit>
      {full ? formatRupiah(amount) : compactRupiah(amount)}
    </ThemedText>
  );
  if (!long) return text;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={full ? 'Shorten' : 'Show every digit'} onPress={() => setFull((f) => !f)}>
      {text}
    </Pressable>
  );
}
