import { useState } from 'react';
import { StyleSheet } from 'react-native';

import { toFormProblem } from '@/lib/errors';
import { Button } from './button';
import { Sheet } from './sheet';
import { ThemedText } from './themed-text';

type Props = {
  title: string;
  message: string;
  confirm: string;
  /** Shown when the failure carries no message of its own. */
  fallback: string;
  onConfirm: () => Promise<void>;
  onClose: () => void;
  /** The button is red: what is asked cannot be taken back. */
  danger?: boolean;
};

/** Asks once more in a panel before doing something. */
export function ConfirmSheet({ title, message, confirm, fallback, onConfirm, onClose, danger }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function go() {
    setError(null);
    setBusy(true);
    try {
      await onConfirm();
      onClose();
    } catch (e) {
      setError(toFormProblem(e).message ?? fallback);
      setBusy(false);
    }
  }

  return (
    <Sheet title={title} onClose={onClose}>
      <ThemedText>{message}</ThemedText>
      {/* Always there, blank until something goes wrong, so the buttons never move. Two lines for the longest message. */}
      <ThemedText variant="error" accessibilityRole={error ? 'alert' : undefined} style={styles.problem}>
        {error ?? ' '}
      </ThemedText>
      <Button title={confirm} variant={danger ? 'danger' : 'primary'} loading={busy} onPress={() => void go()} />
      <Button title="Cancel" variant="ghost" onPress={onClose} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  problem: { minHeight: 40 },
});
