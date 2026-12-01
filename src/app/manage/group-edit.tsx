import { useLocalSearchParams, type Href } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { deleteGroup, updateGroup, type CategoryGroup } from '@/api';
import { BackButton } from '@/components/back-button';
import { Button } from '@/components/button';
import { DeleteLink } from '@/components/delete-link';
import { EmojiPicker } from '@/components/emoji-picker';
import { GroupIcon } from '@/components/group-icon';
import { ChevronIcon } from '@/components/icons';
import { Notice } from '@/components/notice';
import { PanelHeader } from '@/components/panel-header';
import { Screen } from '@/components/screen';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { toFormProblem } from '@/lib/errors';
import { useCategories } from '@/lib/useCategories';
import { useGoBack } from '@/lib/useGoBack';
import { floatingRow, palette, spacing } from '@/theme';
import { useRouter } from '@/lib/useRouter';

/** Edit Group (story 18): its name, icon and circle colour, which its categories share. Its categories open from here too. */
export default function EditGroupScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { groups, failed } = useCategories();
  const found = groups?.find((g) => g.id === id);
  // Kept after a delete, so the page does not turn into an error while it is closing.
  const [last, setLast] = useState(found);
  if (found && found !== last) setLast(found);
  const group = found ?? last;

  if (!group) {
    return (
      <Screen align="top">
        <PanelHeader title="Edit Group" left={<BackButton />} />
        {failed || groups ? <Notice tone="error">Could not load this group. Please go back and try again.</Notice> : <ActivityIndicator color={palette.brand} />}
      </Screen>
    );
  }
  return <GroupForm group={group} />;
}

function GroupForm({ group }: { group: CategoryGroup }) {
  const goBack = useGoBack();
  const router = useRouter();
  const [name, setName] = useState(group.name);
  const [icon, setIcon] = useState(group.icon);
  const [color, setColor] = useState(group.color);
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function save() {
    const trimmed = name.trim();
    setError(trimmed ? undefined : 'Enter a name');
    setNotice(null);
    if (!trimmed) return;
    setBusy(true);
    try {
      await updateGroup(group.id, { name: trimmed, icon, color });
      goBack();
    } catch (e) {
      const p = toFormProblem(e);
      if (p.message === 'Group name already used') setError(p.message);
      else if (p.fields.name) setError(p.fields.name);
      else setNotice(p.message ?? 'Could not save the group. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen
      align="top"
      footer={
        <>
          {notice ? <Notice tone="error">{notice}</Notice> : null}
          <Button title="Save" loading={busy} onPress={() => void save()} />
        </>
      }
    >
      <PanelHeader title="Edit Group" left={<BackButton />} />
      <EmojiPicker label="Group Icon" value={icon} color={color} onChange={setIcon} onColor={setColor} />
      <TextField
        label="Group Name"
        value={name}
        onChangeText={(text) => {
          setName(text);
          setError(undefined);
        }}
        error={error}
        maxLength={60}
        counter
        autoCapitalize="words"
      />
      <View style={styles.field}>
        <ThemedText variant="label">Categories</ThemedText>
        {group.categories.length === 0 ? (
          <ThemedText variant="caption">No categories yet</ThemedText>
        ) : (
          <View style={styles.card}>
            {group.categories.map((c, i) => (
              <Pressable
                key={c.id}
                accessibilityRole="button"
                accessibilityLabel={`Edit category ${c.name}`}
                onPress={() => router.push(`/manage/category-edit?id=${c.id}` as Href)}
                style={[styles.row, i > 0 && styles.rowLine]}
              >
                {/* The colour being picked, so it shows before saving. */}
                <GroupIcon icon={c.icon} color={color} size={32} />
                <ThemedText style={styles.name}>{c.name}</ThemedText>
                <ChevronIcon color={palette.textMuted} direction="right" />
              </Pressable>
            ))}
          </View>
        )}
      </View>
      <DeleteLink
        label="Delete Group"
        title={`Delete ${group.name}?`}
        message="It leaves your groups. A group can only be deleted once it has no categories. This cannot be undone."
        fallback="Could not delete the group. Please try again."
        onDelete={() => deleteGroup(group.id)}
        onDone={goBack}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.xs },
  card: { ...floatingRow, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 56, paddingHorizontal: spacing.md },
  rowLine: { borderTopWidth: 1, borderTopColor: palette.appBorder },
  name: { flex: 1 },
});
