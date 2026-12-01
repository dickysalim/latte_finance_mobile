import { Pressable, StyleSheet } from 'react-native';

import { palette, roundButton } from '@/theme';
import { useGoBack } from '@/lib/useGoBack';
import { ChevronIcon } from './icons';

/** The round Back button at the left of a page header. */
export function BackButton() {
  const goBack = useGoBack();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={goBack} hitSlop={8} style={styles.back}>
      <ChevronIcon color={palette.textHeading} direction="left" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  back: roundButton,
});
