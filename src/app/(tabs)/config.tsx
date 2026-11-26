import { useRouter, type Href } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { useAuth } from '@/auth/provider';
import { AppScreen } from '@/components/app-screen';
import { Button } from '@/components/button';
import { MenuList } from '@/components/menu-list';
import { PanelHeader } from '@/components/panel-header';
import { ThemedText } from '@/components/themed-text';
import { displayName } from '@/lib/displayName';
import { EDIT_MENU } from '@/lib/householdMenu';
import { fontFamily, palette, radius, spacing } from '@/theme';

/** Config (story 57): who is signed in, editing your profile and the household settings, and Log out. */
export default function ConfigScreen() {
  const { me, signOut } = useAuth();
  const router = useRouter();
  const name = displayName(me?.name);

  return (
    <AppScreen>
      <PanelHeader title="Config" />

      <View style={[styles.panel, styles.who]}>
        <View style={styles.avatar}>
          <ThemedText style={styles.initial}>{name.charAt(0)}</ThemedText>
        </View>
        <View style={styles.names}>
          <ThemedText variant="headline">{name}</ThemedText>
          {me?.username ? <ThemedText variant="caption">@{me.username}</ThemedText> : null}
        </View>
      </View>

      <MenuList items={EDIT_MENU} />

      <Button variant="secondary" title="Log out" onPress={() => void signOut()} />
      <Pressable accessibilityRole="link" accessibilityLabel="Delete account" onPress={() => router.push('/manage/delete-account' as Href)} hitSlop={8} style={styles.deleteLink}>
        <ThemedText variant="bodyStrong" style={styles.deleteText}>Delete account</ThemedText>
      </Pressable>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  panel: {
    padding: spacing.lg,
    borderRadius: radius.lg + 4,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: palette.appBorder,
    backgroundColor: palette.surface,
  },
  who: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  avatar: { width: 52, height: 52, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.brand },
  initial: { fontFamily: fontFamily.headingBold, fontSize: 22, color: palette.onBrand },
  names: { flex: 1, gap: 2 },
  deleteLink: { alignSelf: 'center', paddingVertical: spacing.sm },
  deleteText: { color: palette.error, textDecorationLine: 'underline' },
});
