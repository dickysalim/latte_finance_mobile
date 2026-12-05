import { type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { listCategories, onCategoriesChanged, type CategoryGroup } from '@/api';
import { BackButton } from '@/components/back-button';
import { CategoryRows } from '@/components/category-rows';
import { ChoicePills } from '@/components/choice-pills';
import { Fab } from '@/components/fab';
import { GroupIcon } from '@/components/group-icon';
import { ChevronIcon } from '@/components/icons';
import { PanelHeader } from '@/components/panel-header';
import { Screen } from '@/components/screen';
import { SkeletonRows, StateCard } from '@/components/state-card';
import { ThemedText } from '@/components/themed-text';
import { useSpot } from '@/lib/spot';
import { useLoaded } from '@/lib/useLoaded';
import { useRouter } from '@/lib/useRouter';
import { floatingRow, palette, radius, spacing } from '@/theme';

const TYPES = [
  { value: 'expense', label: 'Expense' },
  { value: 'income', label: 'Income' },
] as const;

export const countOf = (n: number) => (n === 0 ? 'No categories yet' : `${n} ${n === 1 ? 'category' : 'categories'}`);

/** Category (stories 18, 34): the household's groups, each with its icon and its categories under it. Tapping a group or a category opens it. */
export default function CategoriesScreen() {
  const router = useRouter();
  const lit = useSpot();
  const { data: groups, failed, retry } = useLoaded(listCategories, onCategoriesChanged, '', 'categories');
  const [picked, setPicked] = useState<CategoryGroup['type'] | null>(null);
  // Back from saving one, its type is on show.
  const spotted = groups?.find((g) => g.categories.some((c) => c.id === lit))?.type;
  const type = picked ?? spotted ?? 'expense';
  if (spotted && !picked) setPicked(spotted);

  return (
    <Screen align="top" floating={<Fab label="Add New Category" onPress={() => router.push(`/manage/category-new?type=${type}` as Href)} />}>
      <PanelHeader title="Category" left={<BackButton />} />
      <View style={styles.page}>
        <ChoicePills options={TYPES} value={type} equal onChange={setPicked} />
        {failed ? (
          <StateCard title="Could not load the categories" text="Check the connection and try again." onRetry={retry} />
        ) : !groups ? (
          <SkeletonRows />
        ) : (
          groups
            .filter((g) => g.type === type)
            .map((g) => (
              <View key={g.id} style={styles.card}>
                <Pressable accessibilityRole="button" accessibilityLabel={`Edit group ${g.name}`} onPress={() => router.push(`/manage/group-edit?id=${g.id}` as Href)} style={styles.group}>
                  <GroupIcon icon={g.icon} color={g.color} />
                  <View style={styles.grow}>
                    <ThemedText variant="rowTitle">{g.name}</ThemedText>
                    <ThemedText variant="caption">{countOf(g.categories.length)}</ThemedText>
                  </View>
                  <ChevronIcon color={palette.textHint} direction="right" size={16} />
                </Pressable>
                <CategoryRows group={g} tree lit={lit} />
              </View>
            ))
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  page: { gap: 10 },
  card: { ...floatingRow, borderRadius: radius.card, padding: spacing.md },
  group: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  grow: { flex: 1 },
});
