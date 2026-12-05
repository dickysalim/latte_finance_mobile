import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { deactivateAccount } from '@/api';
import { useAuth } from '@/auth/provider';
import { BackButton } from '@/components/back-button';
import { Button } from '@/components/button';
import { LineCard, SecretLine } from '@/components/form/lines';
import { Notice } from '@/components/notice';
import { PanelHeader } from '@/components/panel-header';
import { Screen } from '@/components/screen';
import { Sheet } from '@/components/sheet';
import { ThemedText } from '@/components/themed-text';
import { displayName } from '@/lib/displayName';
import { toFormProblem } from '@/lib/errors';
import { limits } from '@/lib/validation';
import { floatingRow, fontFamily, palette, radius, spacing } from '@/theme';

const HAPPENS = [
  { title: 'Closed for good', text: 'It cannot be undone.', icon: 'M6 6l12 12M18 6 6 18', grave: true },
  { title: 'Logged out everywhere', text: 'On every device you are signed in on.', icon: 'M10 4H5v16h5M14 8l4 4-4 4M18 12H9', grave: true },
  { title: 'What you recorded stays', text: 'It stays in the household, with your name.', icon: 'M6 3h12v18l-3-2-3 2-3-2-3 2ZM9 8h6M9 12h6' },
  { title: 'A household you own', text: 'If others are in it, the longest-standing member becomes its owner.', icon: 'M4 18h16M4 15 3 7l5 4 4-6 4 6 5-4-1 8Z' },
];

/** Delete account (story 46): closes the account for good, after asking once more. What the person wrote stays in the household. */
export default function DeleteAccountScreen() {
  const { me, signOut } = useAuth();
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const name = displayName(me?.name);

  async function close() {
    if (!me) return;
    setNotice(null);
    setBusy(true);
    try {
      await deactivateAccount(me.has_password ? password : undefined);
      await signOut();
    } catch (e) {
      const p = toFormProblem(e);
      if (p.code === 'wrong_password') setError(p.message);
      else setNotice(p.message ?? 'Could not delete the account. Please try again.');
      setAsking(false);
      setBusy(false);
    }
  }

  return (
    <Screen
      align="top"
      footer={
        <>
          {notice ? <Notice tone="error">{notice}</Notice> : null}
          <Button title="Delete my account" variant="danger" disabled={!me || (me.has_password && !password)} onPress={() => setAsking(true)} />
        </>
      }
    >
      <PanelHeader title="Delete Account" left={<BackButton />} />
      <View style={styles.page}>
        <View style={[styles.card, styles.who]}>
          <View style={styles.initial}>
            <ThemedText style={styles.letter}>{name.charAt(0)}</ThemedText>
          </View>
          <View style={styles.grow}>
            <ThemedText variant="rowTitle">{name}</ThemedText>
            {me?.username ? <ThemedText variant="caption">@{me.username}</ThemedText> : null}
          </View>
        </View>
        <ThemedText style={styles.heading}>What happens</ThemedText>
        <View style={styles.card}>
          {HAPPENS.map((h, i) => (
            <View key={h.title} style={[styles.row, i > 0 && styles.divided]}>
              <View style={[styles.mark, h.grave && styles.grave]}>
                <Svg width={18} height={18} viewBox="0 0 24 24">
                  <Path d={h.icon} stroke={h.grave ? palette.error : palette.brand} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" fill="none" />
                </Svg>
              </View>
              <View style={styles.grow}>
                <ThemedText variant="rowTitle">{h.title}</ThemedText>
                <ThemedText variant="caption">{h.text}</ThemedText>
              </View>
            </View>
          ))}
        </View>
        {me?.has_password ? (
          <>
            <ThemedText style={styles.heading}>Confirm it is you</ThemedText>
            <LineCard>
              <SecretLine
                key="password"
                label="Current password"
                value={password}
                onChangeText={(text) => {
                  setPassword(text);
                  setError(undefined);
                }}
                error={error}
                maxLength={limits.password}
                autoComplete="current-password"
              />
            </LineCard>
          </>
        ) : null}
      </View>
      {asking ? (
        <Sheet title="Delete account?" onClose={() => setAsking(false)}>
          <ThemedText>Your account is closed for good. This cannot be undone.</ThemedText>
          <Button title="Delete account" variant="danger" loading={busy} onPress={() => void close()} />
          <Pressable accessibilityRole="button" accessibilityLabel="Cancel" onPress={() => setAsking(false)} style={styles.cancel}>
            <ThemedText variant="bodyStrong">Cancel</ThemedText>
          </Pressable>
        </Sheet>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  page: { gap: 10 },
  card: { ...floatingRow, borderRadius: radius.card },
  who: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  initial: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: radius.full, backgroundColor: palette.brand },
  letter: { fontFamily: fontFamily.headingBold, fontSize: 16, color: palette.onBrand },
  heading: { fontFamily: fontFamily.headingSemiBold, fontSize: 13, color: palette.textMuted, marginTop: spacing.sm, marginHorizontal: spacing.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  divided: { borderTopWidth: 1, borderTopColor: palette.surfacePressed },
  mark: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center', borderRadius: radius.full, backgroundColor: palette.border },
  grave: { backgroundColor: palette.errorSurface },
  grow: { flex: 1, minWidth: 0 },
  cancel: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
});
