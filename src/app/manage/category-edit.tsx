import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator } from 'react-native';

import { deleteCategory, updateCategory, type CategoryGroup } from '@/api';
import { BackButton } from '@/components/back-button';
import { Button } from '@/components/button';
import { DeleteLink } from '@/components/delete-link';
import { EmojiPicker } from '@/components/emoji-picker';
import { GroupSelect } from '@/components/group-select';
import { Notice } from '@/components/notice';
import { PanelHeader } from '@/components/panel-header';
import { Screen } from '@/components/screen';
import { TextField } from '@/components/text-field';
import { toFormProblem } from '@/lib/errors';
import { useCategories } from '@/lib/useCategories';
import { useGoBack } from '@/lib/useGoBack';
import { palette } from '@/theme';

type Category = CategoryGroup['categories'][number];

/** Edit Category (story 18): its name, icon and group. It can only move to a group of the same type. */
export default function EditCategoryScreen() {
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
        <PanelHeader title="Edit Category" left={<BackButton />} />
        {failed || groups ? <Notice tone="error">Could not load this category. Please go back and try again.</Notice> : <ActivityIndicator color={palette.brand} />}
      </Screen>
    );
  }
  return <CategoryForm category={category} group={group} options={groups.filter((g) => g.type === group.type)} />;
}

function CategoryForm({ category, group, options }: { category: Category; group: CategoryGroup; options: CategoryGroup[] }) {
  const goBack = useGoBack();
  const [name, setName] = useState(category.name);
  const [icon, setIcon] = useState(category.icon);
  const [groupId, setGroupId] = useState(group.id);
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const color = options.find((g) => g.id === groupId)?.color ?? group.color;

  async function save() {
    const trimmed = name.trim();
    setError(trimmed ? undefined : 'Enter a name');
    setNotice(null);
    if (!trimmed) return;
    setBusy(true);
    try {
      await updateCategory(category.id, { name: trimmed, icon, group_id: groupId });
      goBack();
    } catch (e) {
      const p = toFormProblem(e);
      if (p.message === 'Category name already used') setError(p.message);
      else if (p.fields.name) setError(p.fields.name);
      else setNotice(p.message ?? 'Could not save the category. Please try again.');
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
      <PanelHeader title="Edit Category" left={<BackButton />} />
      <EmojiPicker label="Category Icon" value={icon} color={color} onChange={setIcon} />
      <TextField
        label="Category Name"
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
      <GroupSelect groups={options} value={groupId} onChange={setGroupId} />
      <DeleteLink
        label="Delete Category"
        title={`Delete ${category.name}?`}
        message="It leaves your categories. What was recorded under it stays in the history. This cannot be undone."
        fallback="Could not delete the category. Please try again."
        onDelete={() => deleteCategory(category.id)}
        onDone={goBack}
      />
    </Screen>
  );
}
