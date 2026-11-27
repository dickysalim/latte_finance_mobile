import { StyleSheet, View } from 'react-native';

import { passwordStrength, limits } from '@/lib/validation';
import { colors, palette, radius, spacing } from '@/theme';
import { TextField } from './text-field';
import { ThemedText } from './themed-text';

const barColor = { 1: palette.error, 2: colors.latte500, 3: colors.latte700, 4: palette.success } as const;

/** Four bars and a word under the password: Weak, Fair, Good or Strong. */
function StrengthMeter({ password, username }: { password: string; username: string }) {
  const { level, label } = passwordStrength(password, username);
  if (level === 0) return null;
  return (
    <View accessibilityLabel={`Password strength: ${label}`} style={styles.meter}>
      <View style={styles.bars}>
        {[1, 2, 3, 4].map((n) => (
          <View key={n} style={[styles.bar, n <= level && { backgroundColor: barColor[level as 1 | 2 | 3 | 4] }]} />
        ))}
      </View>
      <ThemedText variant="caption">{label}</ThemedText>
    </View>
  );
}

type Props = {
  label?: string;
  password: string;
  repeat: string;
  onPassword: (text: string) => void;
  onRepeat: (text: string) => void;
  passwordError?: string;
  repeatError?: string;
  /** The cleaned username typed on the same form, so a password that contains it counts as weak. */
  username?: string;
  onSubmit: () => void;
};

/** New-password pair: the password with a strength meter, then the same password again. */
export function PasswordFields({ label = 'Password', password, repeat, onPassword, onRepeat, passwordError, repeatError, username = '', onSubmit }: Props) {
  return (
    <>
      <View style={styles.group}>
        <TextField
          label={label}
          value={password}
          onChangeText={onPassword}
          error={passwordError}
          hint="8 to 64 characters with a lowercase letter, an uppercase letter and a number."
          secureTextEntry
          maxLength={limits.password}
          autoCapitalize="none"
          autoComplete="new-password"
          textContentType="newPassword"
        />
        <StrengthMeter password={password} username={username} />
      </View>
      <TextField
        label="Repeat password"
        value={repeat}
        onChangeText={onRepeat}
        error={repeatError}
        secureTextEntry
        maxLength={limits.password}
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="go"
        onSubmitEditing={onSubmit}
      />
    </>
  );
}

const styles = StyleSheet.create({
  group: { gap: spacing.sm },
  meter: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  bars: { flex: 1, flexDirection: 'row', gap: spacing.xs },
  bar: { flex: 1, height: 4, borderRadius: radius.full, backgroundColor: colors.latte200 },
});
