import { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { ConfirmSheet } from './confirm-sheet';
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

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={() => setConfirming(true)}
        hitSlop={8}
        style={styles.link}
      >
        <ThemedText variant="caption" style={styles.text}>
          {label}
        </ThemedText>
      </Pressable>
      {confirming ? (
        <ConfirmSheet
          title={title}
          message={message}
          confirm={confirm}
          fallback={fallback}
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
});
