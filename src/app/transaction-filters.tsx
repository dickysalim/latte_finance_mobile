import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { listAccounts, listCategories, listMembers } from '@/api';
import { BackButton } from '@/components/back-button';
import { Button } from '@/components/button';
import { Checkbox } from '@/components/checkbox';
import { Collapse, TurningChevron } from '@/components/collapse';
import { LoadGate } from '@/components/load-gate';
import { PanelHeader } from '@/components/panel-header';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { displayName } from '@/lib/displayName';
import { applyFilters, filterCount, KINDS, NO_FILTERS, type Filters } from '@/lib/history';
import { setHistory, useHistory } from '@/lib/historyStore';
import { useGoBack } from '@/lib/useGoBack';
import { floatingRow, palette, spacing } from '@/theme';

type Option = { value: string; label: string };
type Choices = { accounts: Option[]; groups: Option[]; categories: Option[]; members: Option[] };

async function load(): Promise<Choices> {
  const [accounts, groups, members] = await Promise.all([listAccounts(), listCategories(), listMembers()]);
  return {
    accounts: accounts.map((a) => ({ value: a.id, label: a.name })),
    groups: groups.map((g) => ({ value: g.id, label: g.name })),
    categories: groups.flatMap((g) => g.categories.filter((c) => c.is_active).map((c) => ({ value: c.id, label: `${c.name} · ${g.name}` }))),
    members: members.map((m) => ({ value: m.user_id, label: displayName(m.name) })),
  };
}

/** The whole-page filter of the Transactions tab. A tick applies at once. */
export default function TransactionFiltersScreen() {
  return (
    <LoadGate title="Filters" load={load} problem="Could not load the filters. Please try again.">
      {(choices) => <Form choices={choices} />}
    </LoadGate>
  );
}

function Form({ choices }: { choices: Choices }) {
  const goBack = useGoBack();
  const { filters, search, rows } = useHistory();
  const [open, setOpen] = useState<keyof Filters | null>(null);
  // Someone who has left the household can still be the one who recorded a row.
  const gone = [...new Set((rows ?? []).map((t) => t.created_by))].filter((id) => !choices.members.some((m) => m.value === id));
  const sections: { key: keyof Filters; title: string; options: Option[] }[] = [
    { key: 'accounts', title: 'Account', options: choices.accounts },
    { key: 'types', title: 'Type', options: KINDS },
    { key: 'groups', title: 'Group', options: choices.groups },
    { key: 'categories', title: 'Category', options: choices.categories },
    { key: 'flagged', title: 'Flagged', options: [{ value: 'flagged', label: 'Flagged' }, { value: 'unflagged', label: 'Not flagged' }] },
    { key: 'createdBy', title: 'Created By', options: [...choices.members, ...gone.map((id, i) => ({ value: id, label: gone.length > 1 ? `Former member ${i + 1}` : 'Former member' }))] },
  ];
  const toggle = (key: keyof Filters, value: string) => {
    const list = filters[key] as string[];
    const next = list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
    setHistory({ filters: { ...filters, [key]: next } });
  };
  const matches = rows ? applyFilters(rows, filters, search).length : null;

  return (
    <Screen align="top" footer={<Button title={matches === null ? 'Show results' : `Show ${matches} ${matches === 1 ? 'result' : 'results'}`} onPress={goBack} />}>
      <PanelHeader
        title="Filters"
        left={<BackButton />}
        right={
          <Pressable accessibilityRole="button" accessibilityLabel="Clear all" disabled={!filterCount(filters)} onPress={() => setHistory({ filters: NO_FILTERS })} hitSlop={8}>
            <ThemedText variant="bodyStrong" style={[styles.clear, !filterCount(filters) && styles.off]}>Clear all</ThemedText>
          </Pressable>
        }
      />
      <View style={styles.list}>
        {sections.map((s) => {
          const on = filters[s.key] as string[];
          const summary = s.options.filter((o) => on.includes(o.value)).map((o) => o.label).join(', ') || 'All';
          const expanded = open === s.key;
          return (
            <View key={s.key} style={styles.card}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={s.title}
                accessibilityState={{ expanded }}
                aria-expanded={expanded}
                onPress={() => setOpen(expanded ? null : s.key)}
                style={styles.head}
              >
                <ThemedText variant="rowTitle">{s.title}</ThemedText>
                <ThemedText variant="rowDetail" numberOfLines={1} style={styles.summary}>
                  {summary}
                </ThemedText>
                <TurningChevron open={expanded} size={16} />
              </Pressable>
              <Collapse open={expanded}>
                {() => (
                  <View style={styles.options}>
                    {s.options.length === 0 ? <ThemedText variant="caption">Nothing to choose from.</ThemedText> : null}
                    {s.options.map((o) => (
                      <Checkbox key={o.value} label={o.label} accessibilityLabel={`${s.title}: ${o.label}`} checked={on.includes(o.value)} onToggle={() => toggle(s.key, o.value)} />
                    ))}
                  </View>
                )}
              </Collapse>
            </View>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.sm },
  card: { ...floatingRow },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 56, paddingHorizontal: spacing.md },
  summary: { flex: 1, textAlign: 'right' },
  options: { gap: spacing.md, padding: spacing.md, borderTopWidth: 1, borderTopColor: palette.appBorder },
  clear: { color: palette.brand },
  off: { opacity: 0.35 },
});
