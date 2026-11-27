import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

import { createCategory, createGroup, listCategories, type CategoryGroup } from '@/api';
import { BackButton } from '@/components/back-button';
import { Button } from '@/components/button';
import { EmojiPicker } from '@/components/emoji-picker';
import { GroupSelect, NEW_GROUP } from '@/components/group-select';
import { Notice } from '@/components/notice';
import { PanelHeader } from '@/components/panel-header';
import { Screen } from '@/components/screen';
import { TextField } from '@/components/text-field';
import { toFormProblem } from '@/lib/errors';
import { DEFAULT_CATEGORY_ICON, DEFAULT_GROUP_ICON } from '@/lib/emojiIcons';
import { DEFAULT_GROUP_COLOR } from '@/lib/groupStyle';
import { useGoBack } from '@/lib/useGoBack';

type Field = 'name' | 'group_id' | 'group_name';

/** Add Category (story 18): its name, icon and group, which can be a new one with its own icon and colour. */
export default function NewCategoryScreen() {
  const goBack = useGoBack();
  const params = useLocalSearchParams<{ type?: string }>();
  const type: CategoryGroup['type'] = params.type === 'income' ? 'income' : 'expense';
  const [groups, setGroups] = useState<CategoryGroup[]>([]);
  const [name, setName] = useState('');
  const [groupId, setGroupId] = useState<string | null>(null);
  const [groupName, setGroupName] = useState('');
  const [icon, setIcon] = useState(DEFAULT_GROUP_ICON);
  const [color, setColor] = useState(DEFAULT_GROUP_COLOR);
  const [categoryIcon, setCategoryIcon] = useState(DEFAULT_CATEGORY_ICON);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    listCategories()
      .then((found) => alive && setGroups(found))
      .catch(() => alive && setNotice('Could not load the groups. Please try again.'));
    return () => {
      alive = false;
    };
  }, []);

  const options = groups.filter((g) => g.type === type);
  const chosen = options.find((g) => g.id === groupId);

  const pick = (next: string) => {
    setGroupId(next);
    setErrors((e) => ({ ...e, group_id: undefined }));
  };

  async function save() {
    const category = name.trim();
    const group = groupName.trim();
    const found: Partial<Record<Field, string>> = {};
    if (!category) found.name = 'Enter a name';
    if (!groupId) found.group_id = 'Choose a group';
    if (groupId === NEW_GROUP && !group) found.group_name = 'Enter a group name';
    setErrors(found);
    setNotice(null);
    if (!groupId || Object.keys(found).length > 0) return;

    setBusy(true);
    let target = groupId;
    try {
      if (target === NEW_GROUP) {
        target = await createGroup({ name: group, type, icon, color });
        // The group is saved now: if the category is refused, a retry must not make it again.
        setGroups((list) => [...list, { id: target, name: group, type, icon, color, categories: [] }]);
        setGroupId(target);
      }
      await createCategory({ group_id: target, name: category, icon: categoryIcon });
      goBack();
    } catch (error) {
      const p = toFormProblem(error);
      if (p.message === 'Category name already used') setErrors({ name: p.message });
      else if (p.message === 'Group name already used') setErrors({ group_name: p.message });
      else if (Object.keys(p.fields).length > 0) setErrors(p.fields);
      else setNotice(p.message ?? 'Could not add the category. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  const clear = (field: Field, set: (t: string) => void) => (text: string) => {
    set(text);
    setErrors((e) => ({ ...e, [field]: undefined }));
  };

  return (
    <Screen
      align="top"
      footer={
        <>
          {notice ? <Notice tone="error">{notice}</Notice> : null}
          <Button title="Add Category" loading={busy} onPress={() => void save()} />
        </>
      }
    >
      <PanelHeader title={type === 'income' ? 'Add Income Category' : 'Add Expense Category'} left={<BackButton />} />
      <EmojiPicker
        label="Category Icon"
        value={categoryIcon}
        color={groupId === NEW_GROUP ? color : (chosen?.color ?? DEFAULT_GROUP_COLOR)}
        onChange={setCategoryIcon}
      />
      <TextField label="Category Name" value={name} onChangeText={clear('name', setName)} error={errors.name} maxLength={60} counter autoCapitalize="words" />
      <GroupSelect groups={options} value={groupId} onChange={pick} error={errors.group_id} allowNew />
      {groupId === NEW_GROUP ? (
        <>
          <TextField label="New Group Name" value={groupName} onChangeText={clear('group_name', setGroupName)} error={errors.group_name} maxLength={60} counter autoCapitalize="words" />
          <EmojiPicker label="Group Icon" value={icon} color={color} onChange={setIcon} onColor={setColor} />
        </>
      ) : null}
    </Screen>
  );
}
