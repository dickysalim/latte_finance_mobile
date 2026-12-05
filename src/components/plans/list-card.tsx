import { Children, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { floatingRow, palette, radius } from '@/theme';
import { Moving } from './moving';

/** One white card of rows. A row keeps its place by its key, and travels when the order changes. */
export function ListCard({ children }: { children: ReactNode }) {
  return (
    <View style={styles.card}>
      <View style={styles.clip}>
        {Children.toArray(children).map((row, i) => (
          <Moving key={(row as { key: string }).key} style={i > 0 && styles.divided} landed={(row as { props?: { settled?: { stamping?: boolean } } }).props?.settled?.stamping}>
            {row}
          </Moving>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { ...floatingRow, borderRadius: radius.card },
  clip: { borderRadius: radius.card, overflow: 'hidden' },
  divided: { borderTopWidth: 1, borderTopColor: palette.surfacePressed },
});
