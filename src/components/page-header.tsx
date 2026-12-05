import { Pressable, StyleSheet } from 'react-native';

import { palette, radius, roundButton } from '@/theme';
import { Button } from './button';
import { ChevronIcon } from './icons';
import { PanelHeader } from './panel-header';

/** The header of a page edited in place: Back asks first when it must, and Undo comes once something differs. */
export function PageHeader({ title, onBack, undo }: { title: string; onBack: () => void; undo?: { title: string; onPress: () => void } | null }) {
  return (
    <PanelHeader
      title={title}
      balanced
      left={
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} hitSlop={8} style={styles.back}>
          <ChevronIcon color={palette.textHeading} direction="left" />
        </Pressable>
      }
      right={undo ? <Button title={undo.title} variant="secondary" compact onPress={undo.onPress} style={styles.undo} /> : null}
    />
  );
}

const styles = StyleSheet.create({
  back: roundButton,
  undo: { borderRadius: radius.full, minHeight: 32 },
});
