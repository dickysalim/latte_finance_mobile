import { StyleSheet, TextInput, type TextInputProps, type StyleProp, type TextStyle } from 'react-native';

import { fontFamily, palette, radius, spacing } from '@/theme';

type Props = Omit<TextInputProps, 'style'> & {
  /** What a screen reader says. */
  label: string;
  style?: StyleProp<TextStyle>;
};

/** The rounded search field, the same everywhere. */
export function SearchBar({ label, style, ...props }: Props) {
  return (
    <TextInput
      accessibilityLabel={label}
      placeholder={label}
      placeholderTextColor={palette.textPlaceholder}
      maxLength={100}
      {...props}
      style={[styles.search, style]}
    />
  );
}

const styles = StyleSheet.create({
  search: {
    minWidth: 0,
    height: 44,
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: palette.borderStrong,
    backgroundColor: palette.surface,
    fontFamily: fontFamily.bodyMedium,
    // 16 keeps mobile browsers from zooming in on focus.
    fontSize: 16,
    color: palette.textHeading,
  },
});
