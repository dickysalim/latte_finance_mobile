import { useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { ChevronIcon } from '@/components/icons';
import { PanelHeader } from '@/components/panel-header';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { HOUSEHOLD_MENU } from '@/lib/householdMenu';
import { palette, radius, spacing } from '@/theme';
import { useGoBack } from '@/lib/useGoBack';

/** A page of the Household menu. Its flow is not built yet, and it says so. */
export default function ManageSectionScreen() {
  const goBack = useGoBack();
  const { section } = useLocalSearchParams<{ section?: string }>();
  const item = HOUSEHOLD_MENU.find((m) => m.key === section);

  return (
    <Screen align="top">
      <PanelHeader
        title={item?.label ?? 'Household'}
        left={
          <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={goBack} hitSlop={8} style={styles.back}>
            <ChevronIcon color={palette.textHeading} direction="left" />
          </Pressable>
        }
      />
      <View style={styles.panel}>
        <ThemedText variant="bodyStrong">Not built yet</ThemedText>
        {item ? (
          <ThemedText variant="caption" style={styles.centered}>
            {item.note}
          </ThemedText>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  back: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: radius.full, borderWidth: 1, borderColor: palette.borderStrong, backgroundColor: palette.surface },
  panel: {
    alignItems: 'center',
    gap: spacing.xs,
    padding: spacing.xl,
    borderRadius: radius.lg + 4,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: palette.appBorder,
    backgroundColor: palette.surface,
  },
  centered: { textAlign: 'center' },
});
