import { useRouter, type Href } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppScreen } from '@/components/app-screen';
import { ChevronIcon } from '@/components/icons';
import { PanelHeader } from '@/components/panel-header';
import { ThemedText } from '@/components/themed-text';
import { HOUSEHOLD_MENU } from '@/lib/householdMenu';
import { palette, radius, spacing } from '@/theme';

/** Household: the menu of what the household manages. */
export default function HouseholdScreen() {
  const router = useRouter();

  return (
    <AppScreen>
      <PanelHeader title="Household" />
      <View style={styles.menu}>
        {HOUSEHOLD_MENU.map((item, index) => (
          <Pressable
            key={item.key}
            accessibilityRole="button"
            accessibilityLabel={item.label}
            onPress={() => router.push(`/manage/${item.key}` as Href)}
            style={({ pressed }) => [styles.row, index > 0 && styles.rowLine, pressed && styles.rowPressed]}
          >
            <ThemedText variant="bodyStrong">{item.label}</ThemedText>
            <ChevronIcon color={palette.textHint} direction="right" />
          </Pressable>
        ))}
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  menu: {
    overflow: 'hidden',
    borderRadius: radius.lg + 4,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: palette.appBorder,
    backgroundColor: palette.surface,
  },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 56, paddingHorizontal: spacing.lg },
  rowLine: { borderTopWidth: 1, borderTopColor: palette.appBorder },
  rowPressed: { backgroundColor: palette.surfacePressed },
});
