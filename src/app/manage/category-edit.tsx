import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { deleteCategory, updateCategory, type CategoryGroup } from '@/api';
import { DeleteLink } from '@/components/delete-link';
import { EmojiPicker } from '@/components/emoji-picker';
import { LineCard, TypedLine } from '@/components/form/lines';
import { GroupSelect } from '@/components/group-select';
import { PageHeader } from '@/components/page-header';
import { FormFooter } from '@/components/plans/form-footer';
import { Screen } from '@/components/screen';
import { SkeletonRows, StateCard } from '@/components/state-card';
import { pointAt } from '@/lib/spot';
import { useCategories } from '@/lib/useCategories';
import { useDraft } from '@/lib/useDraft';
import { useGoBack } from '@/lib/useGoBack';
import { useLeaveGuard } from '@/lib/useLeaveGuard';
import { useSubmit } from '@/lib/useSubmit';

type Category = CategoryGroup['categories'][number];

/** Edit Category (story 18): its name, icon and group, changed in place. It can only move to a group of the same type. */
export default function EditCategoryScreen() {
  const goBack = useGoBack();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { groups, failed } = useCategories();
  const found = groups?.find((g) => g.categories.some((c) => c.id === id));
  // Kept after a delete, so the page does not turn into an error while it is closing.
  const [last, setLast] = useState(found);
  if (found && found !== last) setLast(found);
  const group = found ?? last;
  const category = group?.categories.find((c) => c.id === id);

  if (!groups || !group || !category) {
    return (
      <Screen align="top">
        <PageHeader title="Edit Category" onBack={goBack} />
        {failed || groups ? <StateCard title="Could not load this category" text="Go back and try again." /> : <SkeletonRows />}
      </Screen>
    );
  }
  return <Form category={category} group={group} options={groups.filter((g) => g.type === group.type)} />;
}

function Form({ category, group, options }: { category: Category; group: CategoryGroup; options: CategoryGroup[] }) {
  const { draft, set, changed, dirty, reset } = useDraft({ name: category.name, icon: category.icon, groupId: group.id });
  const leave = useLeaveGuard(dirty);
  const { errors, notice, busy, submit, clear } = useSubmit('Could not save the category. Please try again.', { category_name_taken: 'name' });
  const color = options.find((g) => g.id === draft.groupId)?.color ?? group.color;

  const save = () =>
    submit({ name: draft.name.trim() ? undefined : 'Enter a name' }, async () => {
      await updateCategory(category.id, { name: draft.name.trim(), icon: draft.icon, group_id: draft.groupId });
      pointAt(category.id);
      leave.done();
    });

  return (
    <Screen align="top" footer={<FormFooter dirty={dirty} busy={busy} notice={notice} onSave={() => void save()} />}>
      <PageHeader title="Edit Category" onBack={leave.back} undo={dirty ? { title: 'Undo', onPress: reset } : null} />
      <View style={styles.form}>
        <EmojiPicker label="Category Icon" value={draft.icon} color={color} onChange={set('icon')} />
        <LineCard>
          <TypedLine key="name" label="Name" value={draft.name} onChangeText={clear('name', set('name'))} error={errors.name} changed={changed('name')} maxLength={60} placeholder="Category name" autoCapitalize="words" />
          <GroupSelect key="group" groups={options} value={draft.groupId} onChange={set('groupId')} changed={changed('groupId')} />
        </LineCard>
        <DeleteLink
          strong
          label="Delete Category"
          refusal={category.used ? 'This category is used by a budget, a recurring bill or a loan, change them first' : undefined}
          title={`Delete ${category.name}?`}
          message="It leaves your categories. What was recorded under it stays in the history. This cannot be undone."
          fallback="Could not delete the category. Please try again."
          onDelete={async () => {
            await deleteCategory(category.id);
            leave.done();
          }}
          onDone={leave.back}
        />
      </View>
      {leave.sheet}
    </Screen>
  );
}

const styles = StyleSheet.create({ form: { gap: 12 } });
