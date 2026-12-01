import { type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { spacing } from '@/theme';
import { Button } from './button';
import { ThemedText } from './themed-text';
import { useRouter } from '@/lib/useRouter';

type Props = {
  title: string;
  /** Headline of the empty state. */
  emptyTitle: string;
  /** One line under the empty headline. */
  emptyHint: string;
  /** The page holding everything, opened by "See more". */
  more?: Href;
};

/** A Home panel's title, with its "See more" button when it has one. */
function HomeHeading({ title, more }: Pick<Props, 'title' | 'more'>) {
  const router = useRouter();
  return (
    <View style={styles.heading}>
      <ThemedText variant="headline">{title}</ThemedText>
      {more ? <Button title="See more" accessibilityLabel={`See more ${title}`} variant="outline" compact onPress={() => router.push(more)} /> : null}
    </View>
  );
}

/** A Home panel: its heading, then what it holds. */
export function HomeBox({ title, more, children }: Pick<Props, 'title' | 'more'> & { children: ReactNode }) {
  return (
    <View style={styles.panel}>
      <HomeHeading title={title} more={more} />
      {children}
    </View>
  );
}

/** A Home panel with a title and an empty state. Also stands in while a panel loads. */
export function HomeSection({ title, emptyTitle, emptyHint, more }: Props) {
  return (
    <HomeBox title={title} more={more}>
      <View style={styles.empty}>
        <ThemedText variant="bodyStrong">{emptyTitle}</ThemedText>
        <ThemedText variant="caption" style={styles.centered}>
          {emptyHint}
        </ThemedText>
      </View>
    </HomeBox>
  );
}

const styles = StyleSheet.create({
  panel: { gap: spacing.sm },
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  empty: { alignItems: 'center', gap: spacing.xs, paddingVertical: spacing.lg },
  centered: { textAlign: 'center' },
});
