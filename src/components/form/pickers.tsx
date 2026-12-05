import { useState, type ReactNode } from 'react';
import { Keyboard, Pressable, StyleSheet, View } from 'react-native';

import type { Account, CategoryGroup } from '@/api';
import type { AccountIconKey } from '@/lib/accountIcons';
import { accountFigure } from '@/lib/accountFigure';
import { matches } from '@/lib/matches';
import { formatRupiah } from '@/lib/money';
import { colors, floatingRow, palette, radius, spacing } from '@/theme';
import { AccountIcon } from '../account-icon';
import { ChoicePills } from '../choice-pills';
import { GroupIcon } from '../group-icon';
import { Enter, Turn } from '../motion';
import { ChevronIcon } from '../icons';
import { PickerModal } from '../picker-modal';
import { SearchBar } from '../search-bar';
import { ThemedText } from '../themed-text';

/** An account's round mark; dashed while none is picked. */
export function AccountMark({ icon, size = 40 }: { icon?: AccountIconKey; size?: number }) {
  return (
    <View style={[styles.mark, { width: size, height: size }, !icon && styles.hollow]}>
      <AccountIcon name={icon ?? 'wallet'} color={icon ? palette.brand : palette.textHint} size={Math.round(size * 0.55)} />
    </View>
  );
}

/** A category with its icon on its group's colour, wherever it is. */
export function findCategory(groups: CategoryGroup[], id: string | null) {
  for (const g of groups) {
    const c = g.categories.find((x) => x.id === id);
    if (c) return { name: c.name, icon: c.icon, color: g.color, group: g.name };
  }
  return null;
}

type PanelProps = { open: boolean; value: string | null; onPick: (id: string) => void; onClose: () => void };

type CategoryProps = PanelProps & {
  groups: CategoryGroup[];
  /** Offers to pick no category, in these words, on a card of its own at the top. */
  none?: { label: string; onPick: () => void };
};

const TABS: { value: Account['type']; label: string }[] = [
  { value: 'bank_account', label: 'Balance' },
  { value: 'credit_card', label: 'Credit Card' },
  { value: 'saving_account', label: 'Saving' },
];

/** What a panel opens with: an empty search and nothing tapped yet. */
function usePanel(onPick: (id: string) => void, onClose: () => void) {
  const [query, setQuery] = useState('');
  const [tapped, setTapped] = useState<string | null>(null);
  const close = () => {
    // The search field must lose focus before it goes, or the page keeps its footer hidden.
    Keyboard.dismiss();
    setQuery('');
    setTapped(null);
    onClose();
  };
  const pick = (id: string) => {
    close();
    onPick(id);
  };
  const search = <SearchBar label="Search" value={query} onChangeText={setQuery} autoCapitalize="none" autoCorrect={false} />;
  return { query, tapped, setTapped, close, pick, search };
}

const NOTHING = (
  <ThemedText variant="caption" style={{ textAlign: 'center' }}>
    Nothing found
  </ThemedText>
);

/** Accounts by kind, each with what it has to spend. */
export function AccountPanel({ open, accounts, value, onPick, onClose }: PanelProps & { accounts: Account[] }) {
  const panel = usePanel(onPick, onClose);
  const tab = panel.tapped ?? accounts.find((a) => a.id === value)?.type ?? 'bank_account';
  const found = accounts.filter((a) => a.type === tab && matches(a.name, panel.query));
  return (
    <PickerModal
      open={open}
      title="Choose Account"
      onClose={panel.close}
      top={
        <>
          <ChoicePills options={TABS} value={tab as Account['type']} onChange={panel.setTapped} />
          {panel.search}
        </>
      }
    >
      {found.length === 0 ? (
        NOTHING
      ) : (
        <View style={styles.list}>
          {found.map((a, i) => {
            const figure = accountFigure(a);
            return (
              <Choice key={a.id} label={a.name} selected={a.id === value} line={i > 0} onPress={() => panel.pick(a.id)}>
                <AccountMark icon={a.icon} />
                <View style={styles.words}>
                  <ThemedText variant="rowTitle" numberOfLines={2}>
                    {a.name}
                  </ThemedText>
                  <ThemedText style={[styles.figure, !!figure.color && { color: figure.color }]}>{figure.text}</ThemedText>
                  {figure.used === undefined ? null : (
                    <>
                      <View style={styles.bar}>
                        <View style={[styles.filled, { width: `${figure.used * 100}%` }, !!figure.color && { backgroundColor: figure.color }]} />
                      </View>
                      <ThemedText variant="caption">{`Limit ${formatRupiah(a.credit_limit ?? 0)}`}</ThemedText>
                    </>
                  )}
                </View>
              </Choice>
            );
          })}
        </View>
      )}
    </PickerModal>
  );
}

/** One list of groups. A group opens in place, one at a time; a search goes straight to categories. */
export function CategoryPanel({ open, groups, value, onPick, onClose, none }: CategoryProps) {
  const panel = usePanel(onPick, onClose);
  // Until one is tapped: the group of the picked category. '' is every group closed.
  const shown = panel.tapped ?? groups.find((g) => g.categories.some((c) => c.id === value))?.id ?? '';
  const searching = panel.query.trim() !== '';
  const found = searching ? groups.flatMap((g) => g.categories.filter((c) => matches(c.name, panel.query)).map((c) => ({ c, g }))) : [];
  const category = (c: CategoryGroup['categories'][number], g: CategoryGroup, extra: { inside?: boolean; line: boolean }) => (
    <Choice key={c.id} label={c.name} selected={c.id === value} {...extra} onPress={() => panel.pick(c.id)}>
      <GroupIcon icon={c.icon} color={g.color} size={32} />
      <ThemedText variant="rowTitle" style={styles.grow}>
        {c.name}
      </ThemedText>
      {searching ? <ThemedText variant="rowDetail">{g.name}</ThemedText> : null}
    </Choice>
  );
  return (
    <PickerModal open={open} title="Choose Category" onClose={panel.close} top={panel.search}>
      {none && !searching ? (
        <View style={[styles.list, styles.alone]}>
          <Choice
            label={none.label}
            selected={value === null}
            line={false}
            onPress={() => {
              panel.close();
              none.onPick();
            }}
          >
            <ThemedText variant="rowTitle">{none.label}</ThemedText>
          </Choice>
        </View>
      ) : null}
      {(searching ? found.length : groups.length) === 0 ? (
        NOTHING
      ) : (
        <View style={styles.list}>
          {searching
            ? found.map(({ c, g }, i) => category(c, g, { line: i > 0 }))
            : groups.map((g, i) => {
                const opened = g.id === shown;
                const mine = g.categories.find((c) => c.id === value);
                return (
                  <View key={g.id} style={i > 0 && styles.line}>
                    <Pressable accessibilityRole="button" accessibilityLabel={g.name} accessibilityState={{ expanded: opened }} aria-expanded={opened} onPress={() => panel.setTapped(opened ? '' : g.id)} style={styles.choice}>
                      <GroupIcon icon={g.icon} color={g.color} size={32} />
                      <View style={styles.grow}>
                        <ThemedText variant="rowTitle">{g.name}</ThemedText>
                        <ThemedText variant="caption">{mine ? `✓ ${mine.name}` : `${g.categories.length} ${g.categories.length === 1 ? 'category' : 'categories'}`}</ThemedText>
                      </View>
                      <Turn open={opened} by={90} ms={180}>
                        <ChevronIcon color={palette.textHint} direction="right" size={16} />
                      </Turn>
                    </Pressable>
                    {opened ? (
                      <Enter first from={{ y: -6 }} ms={200}>
                        <View style={styles.inside}>{g.categories.map((c) => category(c, g, { inside: true, line: true }))}</View>
                      </Enter>
                    ) : null}
                  </View>
                );
              })}
        </View>
      )}
    </PickerModal>
  );
}

function Choice({ label, selected, line, inside, onPress, children }: { label: string; selected: boolean; line: boolean; inside?: boolean; onPress: () => void; children: ReactNode }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected }} onPress={onPress} style={[styles.choice, line && styles.line, inside && styles.indented, selected && styles.on]}>
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  mark: { alignItems: 'center', justifyContent: 'center', borderRadius: radius.full, backgroundColor: palette.border },
  hollow: { backgroundColor: 'transparent', borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.latte400 },
  list: { ...floatingRow, overflow: 'hidden', marginHorizontal: spacing.sm, marginTop: spacing.xs },
  choice: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  line: { borderTopWidth: 1, borderTopColor: palette.border },
  alone: { marginBottom: spacing.sm },
  inside: { backgroundColor: palette.appRowInset },
  indented: { paddingLeft: 30 },
  on: { backgroundColor: palette.border },
  grow: { flex: 1, minWidth: 0 },
  words: { flex: 1, minWidth: 0, gap: 2 },
  figure: { fontSize: 13, lineHeight: 18, color: palette.textMuted, fontVariant: ['tabular-nums'] },
  bar: { height: 6, borderRadius: radius.full, overflow: 'hidden', backgroundColor: palette.surfacePressed },
  filled: { height: 6, backgroundColor: palette.brand },
});
