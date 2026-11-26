import { useRouter } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';

import { palette, radius } from '@/theme';
import { ChevronIcon } from './icons';

/** The round Back button at the left of a page header. */
export function BackButton() {
  const router = useRouter();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()} hitSlop={8} style={styles.back}>
      <ChevronIcon color={palette.textHeading} direction="left" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  back: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: radius.full, borderWidth: 1, borderColor: palette.borderStrong, backgroundColor: palette.surface },
});
