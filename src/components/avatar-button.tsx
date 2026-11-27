import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { radius, spacing } from '@/theme';
import { ThemedText } from './themed-text';

type Props = {
  /** What a screen reader calls it. */
  label: string;
  caption: string;
  color: string;
  onPress: () => void;
  children: ReactNode;
};

/** A large circle shown like a profile picture, with a line under it saying it can be tapped. */
export function AvatarButton({ label, caption, color, onPress, children }: Props) {
  return (
    <View style={styles.field}>
      <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [styles.circle, { backgroundColor: color }, pressed && styles.pressed]}>
        {children}
      </Pressable>
      <ThemedText variant="caption">{caption}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { alignItems: 'center', gap: spacing.sm },
  circle: { width: 104, height: 104, alignItems: 'center', justifyContent: 'center', borderRadius: radius.full },
  pressed: { opacity: 0.8 },
});
