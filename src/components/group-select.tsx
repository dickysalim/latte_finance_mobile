import { useState, type ReactNode } from 'react';
import { Keyboard, Pressable, StyleSheet, View } from 'react-native';

import type { CategoryGroup } from '@/api';
import { matches } from '@/lib/matches';
import { floatingRow, palette, spacing } from '@/theme';
import { GroupIcon } from './group-icon';
import { PickerModal } from './picker-modal';
import { SearchBar } from './search-bar';
import { PickLine } from './form/lines';
import { ThemedText } from './themed-text';

/** The choice in the list that makes a group on the way. */
export const NEW_GROUP = 'new';

type Props = {
  groups: CategoryGroup[];
  value: string | null;
  onChange: (id: string) => void;
  error?: string;
  /** Offers "+ New group" at the top of the list. */
  allowNew?: boolean;
  changed?: boolean;
};

/** The group a category is in, picked from a full screen. */
export function GroupSelect({ groups, value, onChange, error, allowNew = false, changed }: Props) {
  const [open, setOpen] = useState(false);
  const chosen = groups.find((g) => g.id === value);
  const [query, setQuery] = useState('');
  const found = groups.filter((g) => matches(g.name, query));
  const close = () => {
    // The search field must lose focus before it goes, or the page keeps its footer hidden.
    Keyboard.dismiss();
    setOpen(false);
  };
  const pick = (id: string) => {
    close();
    onChange(id);
  };
  return (
    <>
      <PickLine
        label="Group"
        value={value === NEW_GROUP ? 'New group' : (chosen?.name ?? 'Choose a group')}
        empty={!chosen && value !== NEW_GROUP}
        error={error}
        changed={changed}
        onPress={() => {
          setQuery('');
          setOpen(true);
        }}
      >
        {chosen ? (
          <View style={styles.picked}>
            <GroupIcon icon={chosen.icon} color={chosen.color} size={28} />
            <ThemedText>{chosen.name}</ThemedText>
          </View>
        ) : undefined}
      </PickLine>
      <PickerModal
        open={open}
        title="Choose Group"
        onClose={close}
        top={<SearchBar label="Search groups" value={query} onChangeText={setQuery} autoCapitalize="none" autoCorrect={false} />}
      >
        {found.length === 0 ? (
          <ThemedText variant="caption" style={styles.none}>
            No groups found
          </ThemedText>
        ) : null}
        <View style={[styles.list, !allowNew && found.length === 0 && styles.hidden]}>
          {allowNew ? <Choice label="+ New group" selected={value === NEW_GROUP} onPress={() => pick(NEW_GROUP)} /> : null}
          {found.map((g, i) => (
            <Choice key={g.id} line={allowNew || i > 0} label={g.name} icon={<GroupIcon icon={g.icon} color={g.color} />} selected={g.id === value} onPress={() => pick(g.id)} />
          ))}
        </View>
      </PickerModal>
    </>
  );
}

function Choice({ label, icon, line, selected, onPress }: { label: string; icon?: ReactNode; line?: boolean; selected: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected }} onPress={onPress} style={[styles.choice, line && styles.choiceLine, selected && styles.choiceOn]}>
      {icon}
      <ThemedText variant="rowTitle">{label}</ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  picked: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  list: { ...floatingRow, overflow: 'hidden', marginHorizontal: spacing.sm, marginTop: spacing.xs },
  choice: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 56, paddingHorizontal: spacing.md },
  choiceLine: { borderTopWidth: 1, borderTopColor: palette.appBorder },
  choiceOn: { backgroundColor: palette.appBorder },
  none: { textAlign: 'center', paddingBottom: spacing.sm },
  hidden: { display: 'none' },
});
