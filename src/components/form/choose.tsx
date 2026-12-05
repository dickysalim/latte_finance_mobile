import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { Account, CategoryGroup } from '@/api';
import { accountFigure } from '@/lib/accountFigure';
import { floatingRow, palette, spacing } from '@/theme';
import { GroupIcon } from '../group-icon';
import { ThemedText } from '../themed-text';
import { PickLine } from './lines';
import { PickerModal } from '../picker-modal';
import { Sheet } from '../sheet';
import { AccountMark, AccountPanel, CategoryPanel, findCategory } from './pickers';

type Props = { label: string; value: string | null; onChange: (id: string) => void; error?: string; changed?: boolean };

/** A category as a line, picked from the panel of groups. `saved` names one that is no longer in the list. */
export function CategoryLine({ groups, saved, label, value, onChange, error, changed }: Props & { groups: CategoryGroup[]; saved?: { name: string; icon: string; color: string; group: string } }) {
  const [open, setOpen] = useState(false);
  const category = findCategory(groups, value) ?? (value ? saved : undefined);
  return (
    <>
      <PickLine label={label} value={category?.name ?? 'Choose category'} empty={!category} error={error} changed={changed} tall={!!category} onPress={() => setOpen(true)}>
        {category ? (
          <View style={styles.row}>
            <GroupIcon icon={category.icon} color={category.color} size={28} />
            <View style={styles.grow}>
              <ThemedText>{category.name}</ThemedText>
              {category.group ? <ThemedText variant="caption">{category.group}</ThemedText> : null}
            </View>
          </View>
        ) : undefined}
      </PickLine>
      <CategoryPanel open={open} groups={groups} value={value} onPick={onChange} onClose={() => setOpen(false)} />
    </>
  );
}

/** An account as a line, with what it has to spend, picked from the accounts panel. */
export function AccountLine({ accounts, label, value, onChange, error, changed }: Props & { accounts: Account[] }) {
  const [open, setOpen] = useState(false);
  const account = accounts.find((a) => a.id === value);
  const figure = account && accountFigure(account);
  return (
    <>
      <PickLine label={label} value={account?.name ?? 'Choose account'} empty={!account} error={error} changed={changed} tall={!!account} onPress={() => setOpen(true)}>
        {account && figure ? (
          <View style={styles.row}>
            <AccountMark icon={account.icon} size={28} />
            <View style={styles.grow}>
              <ThemedText>{account.name}</ThemedText>
              <ThemedText style={[styles.figure, !!figure.color && { color: figure.color }]}>{figure.text}</ThemedText>
            </View>
          </View>
        ) : undefined}
      </PickLine>
      <AccountPanel open={open} accounts={accounts} value={value} onPick={onChange} onClose={() => setOpen(false)} />
    </>
  );
}

/** One of a list of words as a line, such as a month. */
export function ListLine({ label, title, options, value, onChange, error, changed, empty = 'Choose' }: Props & { title: string; options: { id: string; label: string }[]; empty?: string }) {
  const [open, setOpen] = useState(false);
  const chosen = options.find((o) => o.id === value);
  return (
    <>
      <PickLine label={label} value={chosen?.label ?? empty} empty={!chosen} error={error} changed={changed} onPress={() => setOpen(true)} />
      <PickerModal open={open} title={title} onClose={() => setOpen(false)}>
        <View style={styles.list}>
          {options.map((o, i) => (
            <Pressable
              key={o.id}
              accessibilityRole="button"
              accessibilityLabel={o.label}
              accessibilityState={{ selected: o.id === value }}
              onPress={() => {
                setOpen(false);
                onChange(o.id);
              }}
              style={[styles.option, i > 0 && styles.divided, o.id === value && styles.on]}
            >
              <ThemedText variant="rowTitle">{o.label}</ThemedText>
            </Pressable>
          ))}
        </View>
      </PickerModal>
    </>
  );
}

/** One of two or so, each explained, picked in a small panel at the bottom. */
export function SheetLine<T extends string>({ label, options, value, onChange }: { label: string; options: readonly { id: T; label: string; text: string }[]; value: T; onChange: (id: T) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <PickLine label={label} value={options.find((o) => o.id === value)!.label} onPress={() => setOpen(true)} />
      {open ? (
        <Sheet title={label} onClose={() => setOpen(false)}>
          {options.map((o) => (
            <Pressable
              key={o.id}
              accessibilityRole="button"
              accessibilityLabel={o.label}
              accessibilityState={{ selected: o.id === value }}
              onPress={() => {
                setOpen(false);
                onChange(o.id);
              }}
              style={[styles.option, styles.choice, o.id === value && styles.on]}
            >
              <ThemedText variant="rowTitle">{o.label}</ThemedText>
              <ThemedText variant="caption">{o.text}</ThemedText>
            </Pressable>
          ))}
        </Sheet>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  choice: { borderRadius: 12, borderWidth: 1, borderColor: palette.border, paddingVertical: 10 },
  list: { ...floatingRow, overflow: 'hidden', marginHorizontal: spacing.sm },
  option: { minHeight: 52, justifyContent: 'center', paddingHorizontal: spacing.md },
  divided: { borderTopWidth: 1, borderTopColor: palette.border },
  on: { backgroundColor: palette.border },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  grow: { flex: 1, minWidth: 0 },
  figure: { fontSize: 13, lineHeight: 18, color: palette.textMuted, fontVariant: ['tabular-nums'] },
});
