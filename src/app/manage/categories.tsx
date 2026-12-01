import { useEffect, useState } from 'react';
import { type Href } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { listCategories, onCategoriesChanged, type CategoryGroup } from '@/api';
import { AddButton } from '@/components/add-button';
import { BackButton } from '@/components/back-button';
import { Button } from '@/components/button';
import { ChoicePills } from '@/components/choice-pills';
import { GroupIcon } from '@/components/group-icon';
import { ChevronIcon } from '@/components/icons';
import { Notice } from '@/components/notice';
import { PanelHeader } from '@/components/panel-header';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { floatingRow, palette, spacing } from '@/theme';
import { useRouter } from '@/lib/useRouter';

const TYPES = [
  { value: 'expense', label: 'Expense' },
  { value: 'income', label: 'Income' },
] as const;

/** Category (stories 18, 34): the household's groups, each with its icon and its categories under it. Tapping a group or a category opens it for changes. */
export default function CategoriesScreen() {
  const router = useRouter();
  const [type, setType] = useState<CategoryGroup['type']>('expense');
  const [groups, setGroups] = useState<CategoryGroup[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    listCategories()
      .then((list) => alive && (setGroups(list), setFailed(false)))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [attempt]);

  useEffect(() => onCategoriesChanged(() => setAttempt((n) => n + 1)), []);

  const shown = (groups ?? []).filter((g) => g.type === type);

  return (
    <Screen align="top">
      <PanelHeader title="Category" left={<BackButton />} right={<AddButton label="Add New Category" onPress={() => router.push(`/manage/category-new?type=${type}` as Href)} />} />
      <ChoicePills options={TYPES} value={type} onChange={setType} />
      {failed ? (
        <>
          <Notice tone="error">Could not load the categories. Please try again.</Notice>
          <Button title="Try again" variant="secondary" onPress={() => setAttempt((n) => n + 1)} />
        </>
      ) : !groups ? (
        <ActivityIndicator color={palette.brand} />
      ) : (
        shown.map((g) => (
          <View key={g.id} style={styles.card}>
            <Pressable accessibilityRole="button" accessibilityLabel={`Edit group ${g.name}`} onPress={() => router.push(`/manage/group-edit?id=${g.id}` as Href)} style={styles.group}>
              <GroupIcon icon={g.icon} color={g.color} />
              <ThemedText variant="rowTitle" style={styles.name}>
                {g.name}
              </ThemedText>
              <ChevronIcon color={palette.textMuted} direction="right" />
            </Pressable>
            {g.categories.length === 0 ? (
              <ThemedText variant="caption" style={styles.empty}>
                No categories yet
              </ThemedText>
            ) : (
              g.categories.map((c, i) => (
                <Pressable key={c.id} accessibilityRole="button" accessibilityLabel={`Edit category ${c.name}`} onPress={() => router.push(`/manage/category-edit?id=${c.id}` as Href)} style={styles.row}>
                  {/* The line from the group's icon: down the rail, then across to this category. The last one stops there. */}
                  <View style={styles.rail}>
                    <View style={[styles.down, i === g.categories.length - 1 && styles.downLast]} />
                    <View style={styles.across} />
                  </View>
                  <GroupIcon icon={c.icon} color={g.color} size={CHILD} />
                  <ThemedText variant="rowTitle" style={styles.name}>{c.name}</ThemedText>
                  <ChevronIcon color={palette.textMuted} direction="right" />
                </Pressable>
              ))
            )}
          </View>
        ))
      )}
    </Screen>
  );
}

const GROUP = 40;
const CHILD = 32;
const ROW = 44;
const LINE = 2;

const styles = StyleSheet.create({
  card: { ...floatingRow, padding: spacing.md },
  group: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  name: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', height: ROW, gap: spacing.sm },
  // As wide as the group's icon, so the line drops from its middle.
  rail: { width: GROUP, height: ROW },
  down: { position: 'absolute', top: 0, bottom: 0, left: (GROUP - LINE) / 2, width: LINE, backgroundColor: palette.borderStrong },
  downLast: { bottom: (ROW - LINE) / 2 },
  across: { position: 'absolute', top: (ROW - LINE) / 2, left: (GROUP + LINE) / 2, right: -spacing.sm, height: LINE, backgroundColor: palette.borderStrong },
  // Lines up under the group's name, past its icon.
  empty: { marginLeft: GROUP + spacing.sm, paddingVertical: spacing.sm },
});
