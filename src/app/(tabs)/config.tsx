import { StyleSheet, View } from 'react-native';

import { useAuth } from '@/auth/provider';
import { AppScreen } from '@/components/app-screen';
import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { displayName, householdLabel } from '@/lib/displayName';
import { fontFamily, palette, radius, spacing } from '@/theme';

/** Config (story 57): who is signed in, and Log out. */
export default function ConfigScreen() {
  const { me, signOut } = useAuth();
  const name = displayName(me?.name);

  return (
    <AppScreen>
      <ThemedText variant="title" accessibilityRole="header">
        Config
      </ThemedText>

      <View style={styles.panel}>
        <View style={styles.who}>
          <View style={styles.avatar}>
            <ThemedText style={styles.initial}>{name.charAt(0)}</ThemedText>
          </View>
          <View style={styles.names}>
            <ThemedText variant="headline">{name}</ThemedText>
            {me?.username ? <ThemedText variant="caption">@{me.username}</ThemedText> : null}
          </View>
        </View>
        <Fact label="Email" value={me?.email ?? '-'} />
        <Fact label="Household" value={householdLabel(me?.household_owner_name) || '-'} />
      </View>

      <Button variant="secondary" title="Log out" onPress={() => void signOut()} />
    </AppScreen>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.fact}>
      <ThemedText variant="caption">{label}</ThemedText>
      <ThemedText variant="bodyStrong">{value}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg + 4,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: palette.appBorder,
    backgroundColor: palette.surface,
  },
  who: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingBottom: spacing.xs },
  avatar: { width: 52, height: 52, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.brand },
  initial: { fontFamily: fontFamily.headingBold, fontSize: 22, color: palette.onBrand },
  names: { flex: 1, gap: 2 },
  fact: { gap: 2, paddingTop: spacing.md, borderTopWidth: 1, borderTopColor: palette.appBorder },
});
