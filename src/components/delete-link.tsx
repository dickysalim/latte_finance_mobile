import { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { toFormProblem } from '@/lib/errors';
import { Button } from './button';
import { Sheet } from './sheet';
import { ThemedText } from './themed-text';

type Props = {
  /** The link at the bottom of the page, for example "Delete Category". */
  label: string;
  /** The question in the panel. */
  title: string;
  message: string;
  /** Shown when the failure carries no message of its own. */
  fallback: string;
  onDelete: () => Promise<void>;
  onDone: () => void;
  /** The button in the panel, when what is asked is not a delete. */
  confirm?: string;
};

/** A small link that asks again in a panel before deleting or ending something. */
export function DeleteLink({ label, title, message, fallback, onDelete, onDone, confirm = 'Delete' }: Props) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    setError(null);
    setBusy(true);
    try {
      await onDelete();
      setConfirming(false);
      setBusy(false);
      onDone();
    } catch (e) {
      setError(toFormProblem(e).message ?? fallback);
      setBusy(false);
    }
  }

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={() => {
          setError(null);
          setConfirming(true);
        }}
        hitSlop={8}
        style={styles.link}
      >
        <ThemedText variant="caption" style={styles.text}>
          {label}
        </ThemedText>
      </Pressable>
      {confirming ? (
        <Sheet title={title} onClose={() => setConfirming(false)}>
          <ThemedText>{message}</ThemedText>
          {/* Always there, blank until something goes wrong, so the buttons never move. Two lines for the longest message. */}
          <ThemedText variant="error" accessibilityRole={error ? 'alert' : undefined} style={styles.problem}>
            {error ?? ' '}
          </ThemedText>
          <Button title={confirm} loading={busy} onPress={() => void remove()} />
          <Button title="Cancel" variant="ghost" onPress={() => setConfirming(false)} />
        </Sheet>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  link: { alignSelf: 'center' },
  text: { textDecorationLine: 'underline' },
  problem: { minHeight: 40 },
});
