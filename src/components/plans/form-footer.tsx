import { StyleSheet, View } from 'react-native';

import { Button } from '../button';
import { LimitWarning } from '../limit-warning';
import { Notice } from '../notice';

type Props = {
  /** The button of a new one, such as "Add Loan". Left out on a saved one, which offers "Save changes" once something differs. */
  add?: string;
  dirty?: boolean;
  busy: boolean;
  notice: string | null;
  warning?: { level: 'near' | 'over'; message: string } | null;
  onSave: () => void;
};

/** What is pinned under a form. A saved record's button has its room kept, so nothing moves when it comes. */
export function FormFooter({ add, dirty, busy, notice, warning, onSave }: Props) {
  return (
    <>
      {warning && (add || dirty) ? <LimitWarning {...warning} /> : null}
      {notice ? <Notice tone="error">{notice}</Notice> : null}
      {add || dirty ? <Button title={add ?? 'Save changes'} loading={busy} onPress={onSave} /> : <View style={styles.room} />}
    </>
  );
}

const styles = StyleSheet.create({ room: { height: 48 } });
