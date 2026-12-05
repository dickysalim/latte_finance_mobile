import { useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Keyboard, Pressable, StyleSheet, View } from 'react-native';

import { evaluate, press, showFormula, type Key } from '@/lib/calculator';
import { formatNumber } from '@/lib/money';
import { usePanelSpace } from '@/lib/panelSpace';
import { controlHeight, fieldBox, palette, radius, spacing, type } from '@/theme';
import { Sheet } from './sheet';
import { ThemedText } from './themed-text';

type Props = {
  label: string;
  /** Plain number text such as "1500.5", or '' for nothing entered. */
  value: string;
  onChange: (value: string) => void;
  error?: string;
  hint?: string;
  disabled?: boolean;
  /** For counts and days: no decimals. */
  whole?: boolean;
};

export const shownNumber = (value: string) => (value === '' ? '0' : formatNumber(Number(value)));

/** The input for money and every other number: tapping it opens the app's calculator instead of the keyboard. */
export function MoneyField({ label, value, onChange, error, hint, disabled, whole }: Props) {
  return (
    <CalculatorPanel value={value} onChange={onChange} whole={whole}>
      {({ open, show }) => (
        <View style={styles.field}>
          <ThemedText variant="label">{label}</ThemedText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityValue={{ text: shownNumber(value) }}
            accessibilityState={{ disabled: !!disabled }}
            disabled={disabled}
            onPress={show}
            style={[styles.box, open && styles.boxOpen, !!error && styles.boxError, disabled && styles.boxOff]}
          >
            <ThemedText style={[styles.text, value === '' && styles.empty]}>{shownNumber(value)}</ThemedText>
          </Pressable>
          {error ? (
            <ThemedText variant="error" accessibilityRole="alert">
              {error}
            </ThemedText>
          ) : hint ? (
            <ThemedText variant="caption">{hint}</ThemedText>
          ) : null}
        </View>
      )}
    </CalculatorPanel>
  );
}

type PanelProps = Pick<Props, 'value' | 'onChange' | 'whole'> & { children: (panel: { open: boolean; show: () => void }) => ReactNode };

/** The app's calculator for whatever opens it. While it is up, what it wraps is kept in view above it. */
export function CalculatorPanel({ value, onChange, whole, children }: PanelProps) {
  const [open, setOpen] = useState(false);
  const box = useRef<ComponentRef<typeof View>>(null);
  const makeRoom = usePanelSpace();
  const close = () => {
    makeRoom(null, 0);
    setOpen(false);
  };
  const show = () => {
    Keyboard.dismiss();
    setOpen(true);
  };
  return (
    <View ref={box} collapsable={false}>
      {children({ open, show })}
      {open ? <Calculator whole={whole} value={value} onChange={onChange} onHeight={(height) => makeRoom(box.current, height)} onClose={close} /> : null}
    </View>
  );
}

type PadKey = { key: Key | 'done'; face: string; name: string };
const digit = (d: Key): PadKey => ({ key: d, face: d, name: d });

const ROWS: PadKey[][] = [
  [{ key: 'clear', face: 'C', name: 'Clear' }, { key: 'back', face: '⌫', name: 'Delete' }, { key: '/', face: '÷', name: 'Divide' }, { key: '*', face: '×', name: 'Multiply' }],
  [digit('7'), digit('8'), digit('9'), { key: '-', face: '−', name: 'Minus' }],
  [digit('4'), digit('5'), digit('6'), { key: '+', face: '+', name: 'Plus' }],
  [digit('1'), digit('2'), digit('3'), { key: '=', face: '=', name: 'Equals' }],
  [digit('0'), digit('000'), { key: ',', face: ',', name: 'Decimal comma' }, { key: 'done', face: 'Done', name: 'Done' }],
];

type CalculatorProps = { whole?: boolean; value: string; onChange: (v: string) => void; onHeight: (height: number) => void; onClose: () => void };

/** The formula and the keys only: the result is written into the field, which stays in view above. */
function Calculator({ whole, value, onChange, onHeight, onClose }: CalculatorProps) {
  const [formula, setFormula] = useState(value);
  // The first digit typed replaces the saved amount; an operator or delete carries on from it.
  const [touched, setTouched] = useState(false);
  const result = evaluate(formula);
  const fits = (n: number) => n >= 0 && (!whole || Number.isInteger(n));
  const problem =
    formula === '' ? null : result === null ? 'That cannot be calculated' : result < 0 ? 'The amount cannot be negative' : fits(result) ? null : 'Use a whole number';

  function tap(key: Key) {
    const startsOver = !touched && /^(\d+|,)$/.test(key);
    const next = press(startsOver ? '' : formula, key);
    setTouched(true);
    setFormula(next);
    const total = evaluate(next);
    if (next === '') onChange('');
    else if (total !== null && fits(total)) onChange(String(total));
  }

  return (
    <Sheet dim={false} onLayout={(e) => onHeight(e.nativeEvent.layout.height)} onClose={onClose}>
      <ThemedText variant={problem ? 'error' : 'caption'} style={styles.formula} testID="calculator-formula">
        {problem ?? (showFormula(formula) || ' ')}
      </ThemedText>
      <View style={styles.pad}>
        {ROWS.map((row) => (
          <View key={row[0].name} style={styles.row}>
            {row.map((k) => {
              const off = (k.key === 'done' && !!problem) || (!!whole && k.key === ',');
              return (
              <Pressable
                key={k.name}
                accessibilityRole="button"
                accessibilityLabel={k.name}
                accessibilityState={{ disabled: off }}
                disabled={off}
                onPress={() => (k.key === 'done' ? onClose() : tap(k.key))}
                style={({ pressed }) => [styles.key, !/^[\d,]/.test(k.face) && styles.keyOperator, k.key === 'done' && styles.keyDone, !!whole && k.key === ',' && styles.keyOff, pressed && styles.keyPressed]}
              >
                <ThemedText variant="bodyStrong" style={[styles.face, k.key === 'done' && styles.faceDone]}>
                  {k.face}
                </ThemedText>
              </Pressable>
              );
            })}
          </View>
        ))}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.xs },
  box: {
    ...fieldBox,
    justifyContent: 'center',
  },
  boxOff: { backgroundColor: palette.surfacePressed },
  boxOpen: { borderColor: palette.primary },
  boxError: { borderColor: palette.errorBorder },
  text: { fontSize: type.input.fontSize },
  empty: { color: palette.textPlaceholder },
  formula: { textAlign: 'right' },
  pad: { gap: spacing.sm },
  row: { flexDirection: 'row', gap: spacing.sm },
  key: { flex: 1, minHeight: controlHeight, alignItems: 'center', justifyContent: 'center', borderRadius: radius.lg, borderWidth: 1, borderColor: palette.borderStrong },
  keyOperator: { backgroundColor: palette.appBorder },
  keyDone: { backgroundColor: palette.primary, borderColor: palette.primary },
  keyPressed: { opacity: 0.6 },
  keyOff: { opacity: 0.3 },
  face: { fontSize: 20 },
  faceDone: { fontSize: 16, color: palette.surface },
});
