import { StyleSheet, View } from 'react-native';

import { useAuth } from '@/auth/provider';
import { AppScreen } from '@/components/app-screen';
import { ThemedText } from '@/components/themed-text';
import { householdLabel } from '@/lib/displayName';
import { palette, radius, spacing } from '@/theme';

/** Household (story 57): whose household this is. The members list comes with /household-members. */
export default function HouseholdScreen() {
  const { me } = useAuth();
  const own = me?.household_id != null && me.household_id === me.home_household_id;

  return (
    <AppScreen>
      <ThemedText variant="title" accessibilityRole="header">
        Household
      </ThemedText>
      <View style={styles.panel}>
        <ThemedText variant="headline">{householdLabel(me?.household_owner_name) || '-'}</ThemedText>
        <ThemedText variant="caption">{own ? 'Your own household' : 'A household you joined'}</ThemedText>
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  panel: {
    gap: spacing.xs,
    padding: spacing.lg,
    borderRadius: radius.lg + 4,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: palette.appBorder,
    backgroundColor: palette.surface,
  },
});
