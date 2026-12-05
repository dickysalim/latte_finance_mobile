import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { deleteGroup, updateGroup, type CategoryGroup } from '@/api';
import { CategoryRows } from '@/components/category-rows';
import { DeleteLink } from '@/components/delete-link';
import { EmojiPicker } from '@/components/emoji-picker';
import { LineCard, TypedLine } from '@/components/form/lines';
import { PageHeader } from '@/components/page-header';
import { FormFooter } from '@/components/plans/form-footer';
import { Screen } from '@/components/screen';
import { SkeletonRows, StateCard } from '@/components/state-card';
import { ThemedText } from '@/components/themed-text';
import { useSpot } from '@/lib/spot';
import { useCategories } from '@/lib/useCategories';
import { useDraft } from '@/lib/useDraft';
import { useGoBack } from '@/lib/useGoBack';
import { useLeaveGuard } from '@/lib/useLeaveGuard';
import { useSubmit } from '@/lib/useSubmit';
import { floatingRow, radius } from '@/theme';

/** Edit Group (story 18): its name, icon and circle colour, which its categories share. Its categories open from here, and are added. */
export default function EditGroupScreen() {
  const goBack = useGoBack();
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
        <PageHeader title="Edit Group" onBack={goBack} />
        {failed || groups ? <StateCard title="Could not load this group" text="Go back and try again." /> : <SkeletonRows />}
      </Screen>
    );
  }
  return <Form group={group} />;
}

function Form({ group }: { group: CategoryGroup }) {
  const lit = useSpot();
  const { draft, set, changed, dirty, reset } = useDraft({ name: group.name, icon: group.icon, color: group.color });
  const leave = useLeaveGuard(dirty);
  const { errors, notice, busy, submit, clear } = useSubmit('Could not save the group. Please try again.', { group_name_taken: 'name' });

  const save = () =>
    submit({ name: draft.name.trim() ? undefined : 'Enter a name' }, async () => {
      await updateGroup(group.id, { name: draft.name.trim(), icon: draft.icon, color: draft.color });
      leave.done();
    });
  const refusal = group.categories.length > 0 ? 'Move or delete its categories first' : group.has_budget ? 'This group has a budget, delete the budget first' : undefined;

  return (
    <Screen align="top" footer={<FormFooter dirty={dirty} busy={busy} notice={notice} onSave={() => void save()} />}>
      <PageHeader title="Edit Group" onBack={leave.back} undo={dirty ? { title: 'Undo', onPress: reset } : null} />
      <View style={styles.form}>
        <EmojiPicker label="Group Icon" value={draft.icon} color={draft.color} onChange={set('icon')} onColor={set('color')} />
        <LineCard>
          <TypedLine key="name" label="Name" value={draft.name} onChangeText={clear('name', set('name'))} error={errors.name} changed={changed('name')} maxLength={60} placeholder="Group name" autoCapitalize="words" />
        </LineCard>
        <ThemedText variant="label">{`Categories · ${group.categories.length}`}</ThemedText>
        <View style={styles.card}>
          <View style={styles.clip}>
            {/* The colour being picked, so it shows before saving. */}
            <CategoryRows group={group} color={draft.color} lit={lit} />
          </View>
        </View>
        <DeleteLink
          strong
          label="Delete Group"
          refusal={refusal}
          title={`Delete ${group.name}?`}
          message="It leaves your groups. A group can only be deleted once it has no categories. This cannot be undone."
          fallback="Could not delete the group. Please try again."
          onDelete={async () => {
            await deleteGroup(group.id);
            leave.done();
          }}
          onDone={leave.back}
        />
      </View>
      {leave.sheet}
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: { gap: 12 },
  card: { ...floatingRow, borderRadius: radius.card },
  clip: { borderRadius: radius.card, overflow: 'hidden' },
});
