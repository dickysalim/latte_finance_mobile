import { useState } from 'react';
import { Keyboard, Pressable, StyleSheet, View } from 'react-native';

import { EMOJI_ICONS } from '@/lib/emojiIcons';
import { matches } from '@/lib/matches';
import { palette, radius, spacing } from '@/theme';
import { AvatarButton } from './avatar-button';
import { ChoicePills } from './choice-pills';
import { ColorPicker } from './color-picker';
import { GroupIcon } from './group-icon';
import { PickerModal } from './picker-modal';
import { TextField } from './text-field';
import { ThemedText } from './themed-text';

type Props = {
  /** Names the circle and its choices, such as "Group Icon". */
  label: string;
  value: string;
  color: string;
  onChange: (icon: string) => void;
  /** When given, the circle's color is picked in the same screen. */
  onColor?: (color: string) => void;
};

const TABS = [
  { value: 'icon', label: 'Icon' },
  { value: 'color', label: 'Color' },
] as const;

/** The picked emoji on its circle; tapping it offers the others, with a search, and the circle colors for a group. */
export function EmojiPicker({ label, value, color, onChange, onColor }: Props) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<'icon' | 'color'>('icon');
  const [query, setQuery] = useState('');

  const close = () => {
    // The search field must lose focus before it goes, or the page keeps its footer hidden.
    Keyboard.dismiss();
    setOpen(false);
  };
  // An emoji from outside the list stays a choice.
  const all = EMOJI_ICONS.some((e) => e.icon === value) ? EMOJI_ICONS : [{ icon: value, words: '' }, ...EMOJI_ICONS];
  const found = all.filter((e) => matches(e.words, query));

  return (
    <>
      <AvatarButton
        label={`Change ${label}`}
        caption={onColor ? 'Tap to change icon and color' : 'Tap to change icon'}
        color={color}
        onPress={() => {
          setTab('icon');
          setQuery('');
          setOpen(true);
        }}
      >
        <ThemedText style={styles.big}>{value}</ThemedText>
      </AvatarButton>

      {open ? (
        <PickerModal
          title={label}
          onClose={close}
          top={
            <>
              {onColor ? (
                <>
                  <View style={styles.preview}>
                    <GroupIcon icon={value} color={color} size={72} />
                  </View>
                  <ChoicePills
                    options={TABS}
                    value={tab}
                    onChange={(next) => {
                      Keyboard.dismiss();
                      setTab(next);
                    }}
                  />
                </>
              ) : null}
              {tab === 'icon' ? <TextField label="Search icons" value={query} onChangeText={setQuery} placeholder="food, car, gift" autoCapitalize="none" autoCorrect={false} /> : null}
            </>
          }
        >
          {tab === 'color' && onColor ? (
            <ColorPicker value={color} onChange={onColor} />
          ) : found.length === 0 ? (
            <ThemedText variant="caption" style={styles.none}>
              No icons found
            </ThemedText>
          ) : (
            <View style={styles.grid} accessibilityRole="radiogroup" accessibilityLabel={label}>
              {found.map(({ icon }) => (
                <Pressable
                  key={icon}
                  accessibilityRole="radio"
                  accessibilityLabel={`${label} ${icon}`}
                  accessibilityState={{ checked: icon === value }}
                  onPress={() => {
                    onChange(icon);
                    // A group stays open, as its color may be next.
                    if (!onColor) close();
                  }}
                  style={styles.cell}
                >
                  {/* The ring is always there, so nothing moves. */}
                  <View style={[styles.ring, icon === value && styles.ringOn]}>
                    <GroupIcon icon={icon} color={icon === value ? color : palette.surface} />
                  </View>
                </Pressable>
              ))}
            </View>
          )}
        </PickerModal>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  big: { fontSize: 52, lineHeight: 68 },
  preview: { alignItems: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: spacing.sm },
  cell: { width: '16.66%', alignItems: 'center' },
  ring: { padding: 2, borderRadius: radius.full, borderWidth: 2, borderColor: 'transparent' },
  ringOn: { borderColor: palette.brand },
  none: { textAlign: 'center' },
});
