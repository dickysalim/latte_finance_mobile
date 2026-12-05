import { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { palette } from '@/theme';
import { Button } from './button';
import { ConfirmSheet } from './confirm-sheet';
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
  /** Red words on a row of their own, at the end of a page that is read. */
  strong?: boolean;
  /** Why it would be refused: said at once, instead of asking. */
  refusal?: string;
};

/** A small link that asks again in a panel before deleting or ending something. */
export function DeleteLink({ label, title, message, fallback, onDelete, onDone, confirm = 'Delete', strong, refusal }: Props) {
  const [confirming, setConfirming] = useState(false);

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={() => setConfirming(true)}
        hitSlop={8}
        style={[styles.link, strong && styles.row]}
      >
        <ThemedText variant={strong ? 'bodyStrong' : 'caption'} style={strong ? styles.red : styles.text}>
          {label}
        </ThemedText>
      </Pressable>
      {confirming && refusal ? (
        <Sheet title="Cannot delete yet" onClose={() => setConfirming(false)}>
          <ThemedText>{refusal}</ThemedText>
          <Button title="OK" onPress={() => setConfirming(false)} />
        </Sheet>
      ) : confirming ? (
        <ConfirmSheet
          title={title}
          message={message}
          confirm={confirm}
          fallback={fallback}
          danger={strong}
          onConfirm={async () => {
            await onDelete();
            setConfirming(false);
            onDone();
          }}
          onClose={() => setConfirming(false)}
        />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  link: { alignSelf: 'center' },
  text: { textDecorationLine: 'underline' },
  row: { minHeight: 48, justifyContent: 'center' },
  red: { color: palette.error },
});
