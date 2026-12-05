import { useContext, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, TextInput, View, type StyleProp, type TextInputProps, type ViewStyle } from 'react-native';

import { transition } from '@/lib/motion';
import Reanimated from 'react-native-reanimated';
import { FieldFocusContext } from '@/lib/fieldFocus';
import { useAutoGrow } from '@/lib/useAutoGrow';
import { colors, floatingRow, fontFamily, palette, radius, spacing, type } from '@/theme';
import { ChevronIcon } from '../icons';
import { ThemedText } from '../themed-text';

/** One white card of lines, divided by thin rules. */
export function LineCard({ children }: { children: ReactNode }) {
  const lines = (Array.isArray(children) ? children.flat() : [children]).filter(Boolean) as ReactNode[];
  return (
    <View style={styles.card}>
      <View style={styles.clip}>
        {lines.map((line, i) => (
          <View key={(line as { key?: string }).key ?? i} style={i > 0 && styles.divided}>
            {line}
          </View>
        ))}
      </View>
    </View>
  );
}

type Marks = {
  /** Differs from what is saved: a bar at the left says so. */
  changed?: boolean;
  error?: string;
};

function Line({ changed, error, style, children }: Marks & { style?: StyleProp<ViewStyle>; children: ReactNode }) {
  return (
    <View style={[styles.line, !!error && styles.bad, style]}>
      {changed ? <View testID="changed" style={styles.bar} /> : null}
      {children}
    </View>
  );
}

function Label({ text, changed, optional, children }: { text: string; changed?: boolean; optional?: boolean; children?: ReactNode }) {
  return (
    <View style={styles.labelBox}>
      <ThemedText style={[styles.label, changed && styles.labelChanged]}>{text}</ThemedText>
      {optional ? <ThemedText style={styles.count}>Optional</ThemedText> : null}
      {children}
    </View>
  );
}

function Problem({ children }: { children: string }) {
  return (
    <ThemedText style={styles.problem} accessibilityRole="alert">
      {children}
    </ThemedText>
  );
}

type PickProps = Marks & {
  label: string;
  /** What is chosen, as words, for a screen reader and for the line itself. */
  value: string;
  /** Drawn instead of the words. */
  children?: ReactNode;
  /** Nothing chosen yet. */
  empty?: boolean;
  onPress: () => void;
  tall?: boolean;
  optional?: boolean;
  /** Cannot be picked yet; the words say what is needed first. */
  disabled?: boolean;
};

/** A value that is picked in a panel. */
export function PickLine({ label, value, children, empty, onPress, tall, optional, disabled, changed, error }: PickProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityValue={{ text: value }}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => pressed && styles.pressed}
    >
      <Line changed={changed} error={error} style={tall && styles.tall}>
        <Label text={label} changed={changed} optional={optional} />
        <View style={styles.value}>
          {error ? <Problem>{error}</Problem> : (children ?? <ThemedText style={[styles.text, empty && styles.empty]}>{value}</ThemedText>)}
        </View>
        {disabled ? null : <ChevronIcon color={palette.textHint} direction="right" size={16} />}
      </Line>
    </Pressable>
  );
}

type NumberProps = Marks & {
  label: string;
  /** Nothing entered: `shown` is a guide. */
  empty: boolean;
  shown: string;
  color?: string;
  /** Read beside its label, with a chevron, instead of at the end of the line. */
  atStart?: boolean;
  /** What is wrong stands where the figure was, instead of beside it. */
  instead?: boolean;
  onPress: () => void;
};

/** A number entered on the calculator. */
export function NumberLine({ label, empty, shown, color, atStart, instead, onPress, changed, error }: NumberProps) {
  const replaced = !!error && (instead || atStart);
  // Words in place of a figure: they get the whole line.
  const guide = atStart && instead && empty;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityValue={{ text: shown }} onPress={onPress} style={({ pressed }) => pressed && styles.pressed}>
      <Line changed={changed} error={error} style={styles.number}>
        <Label text={label} changed={changed} />
        {error && !replaced ? <Problem>{error}</Problem> : null}
        <View style={styles.value}>
          {replaced ? (
            <View style={!atStart && styles.toEnd}>
              <Problem>{error!}</Problem>
            </View>
          ) : (
            <ThemedText style={[styles.text, styles.figure, !atStart && styles.end, guide && styles.text, empty && styles.empty, !!color && { color }]}>{shown}</ThemedText>
          )}
        </View>
        {atStart && !guide ? <ChevronIcon color={palette.textHint} direction="right" size={16} /> : null}
      </Line>
    </Pressable>
  );
}

type TypedProps = Marks & Omit<TextInputProps, 'style' | 'value' | 'onChangeText'> & {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  maxLength: number;
  /** Lines of text may be broken by the person; others only wrap. */
  paragraphs?: boolean;
  /** How high the line is at least. */
  height?: number;
  strong?: boolean;
  optional?: boolean;
  /** At the end of the line, such as a way to what the value names. */
  after?: ReactNode;
};

/** A value typed beside its label. It wraps, the line grows with it, and everything stays centred. */
export function TypedLine({ label, value, onChangeText, maxLength, paragraphs, height = 68, strong, optional, after, changed, error, placeholder, ...input }: TypedProps) {
  const ref = useAutoGrow(value, TEXT_LINE);
  const reportFocus = useContext(FieldFocusContext);
  return (
    <Line changed={changed} error={error} style={[styles.typed, { minHeight: height }]}>
      <Label text={label} changed={changed} optional={optional}>
        <ThemedText style={styles.count}>{`${value.length}/${maxLength}`}</ThemedText>
      </Label>
      <View style={styles.entry}>
        <TextInput
          ref={ref}
          accessibilityLabel={label}
          value={value}
          onChangeText={(next) => onChangeText(paragraphs ? next : next.replace(/\n/g, ' '))}
          maxLength={maxLength}
          placeholder={error && !value ? error : placeholder}
          placeholderTextColor={palette.textPlaceholder}
          selectionColor={palette.primary}
          multiline
          rows={1}
          submitBehavior={paragraphs ? 'newline' : 'blurAndSubmit'}
          onFocus={() => reportFocus(true)}
          onBlur={() => reportFocus(false)}
          style={[styles.input, strong && styles.strong]}
          {...input}
        />
        {error ? (
          // As a placeholder it is already on show when nothing is typed.
          <ThemedText style={[styles.problem, !value && styles.spoken]} accessibilityRole="alert">
            {error}
          </ThemedText>
        ) : null}
      </View>
      {after}
    </Line>
  );
}

/** A password typed beside its label, hidden until asked for. */
export function SecretLine({ label, value, onChangeText, error, ...input }: Marks & Omit<TextInputProps, 'style' | 'value' | 'onChangeText'> & { label: string; value: string; onChangeText: (value: string) => void }) {
  const [shown, setShown] = useState(false);
  const reportFocus = useContext(FieldFocusContext);
  return (
    <Line error={error} style={styles.typed}>
      <Label text={label} />
      <View style={styles.entry}>
        <TextInput
          accessibilityLabel={label}
          value={value}
          onChangeText={onChangeText}
          secureTextEntry={!shown}
          autoCapitalize="none"
          selectionColor={palette.primary}
          onFocus={() => reportFocus(true)}
          onBlur={() => reportFocus(false)}
          style={styles.input}
          {...input}
        />
        {error ? <Problem>{error}</Problem> : null}
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={shown ? 'Hide password' : 'Show password'} onPress={() => setShown((s) => !s)} hitSlop={12}>
        <ThemedText variant="label" style={styles.fixed}>
          {shown ? 'Hide' : 'Show'}
        </ThemedText>
      </Pressable>
    </Line>
  );
}

/** A tick box on a line of its own. */
export function CheckLine({ label, checked, onToggle }: { label: string; checked: boolean; onToggle: () => void }) {
  return (
    <Pressable accessibilityRole="checkbox" accessibilityLabel={label} accessibilityState={{ checked }} aria-checked={checked} onPress={onToggle} style={({ pressed }) => pressed && styles.pressed}>
      <Line>
        <View style={[styles.check, checked && styles.checkOn]}>{checked ? <ThemedText style={styles.tick}>✓</ThemedText> : null}</View>
        <ThemedText variant="label">{label}</ThemedText>
      </Line>
    </Pressable>
  );
}

export function SwitchLine({ label, on, onToggle, changed, strong }: { label: string; on: boolean; onToggle: () => void; changed?: boolean; strong?: boolean }) {
  return (
    <Pressable accessibilityRole="switch" accessibilityLabel={label} accessibilityState={{ checked: on }} aria-checked={on} onPress={onToggle} style={({ pressed }) => pressed && styles.pressed}>
      <Line changed={changed}>
        <ThemedText variant={strong ? 'label' : 'body'} style={styles.grow}>
          {label}
        </ThemedText>
        <Reanimated.View style={[styles.switch, transition(['backgroundColor'], 200), on && styles.switchOn]}>
          <Reanimated.View style={[styles.knob, transition(['transform'], 200), { transform: [{ translateX: on ? 18 : 0 }] }]} />
        </Reanimated.View>
      </Line>
    </Pressable>
  );
}

/** A value that cannot be changed here. */
export function FixedLine({ label, value, start }: { label: string; value: string; /** Beside the label, where the values above it are read. */ start?: boolean }) {
  return (
    <Line>
      {start ? <Label text={label} /> : <ThemedText style={styles.label}>{label}</ThemedText>}
      <ThemedText style={[styles.plain, styles.value, !start && styles.end, styles.fixed]}>{value}</ThemedText>
    </Line>
  );
}

/** One line of typed text. */
const TEXT_LINE = 22;

const styles = StyleSheet.create({
  card: floatingRow,
  // Inside the card, so the shadow stays and the lines do not poke out of the corners.
  clip: { borderRadius: radius.lg, overflow: 'hidden' },
  divided: { borderTopWidth: 1, borderTopColor: palette.border },
  line: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 48, paddingHorizontal: spacing.md, paddingVertical: 6 },
  tall: { minHeight: 64, paddingVertical: 12 },
  number: { minHeight: 56 },
  typed: { paddingVertical: 12 },
  bad: { backgroundColor: palette.errorSurface },
  pressed: { backgroundColor: palette.surfacePressed },
  bar: { position: 'absolute', left: 0, top: 8, bottom: 8, width: 4, borderTopRightRadius: 4, borderBottomRightRadius: 4, backgroundColor: palette.brand },
  labelBox: { width: 84, gap: 2 },
  label: { fontSize: 12, lineHeight: 16, color: palette.textHint },
  labelChanged: { fontFamily: fontFamily.bodySemiBold, color: palette.textHeading },
  count: { fontSize: 11, lineHeight: 16, color: palette.textHint, fontVariant: ['tabular-nums'] },
  value: { flex: 1, minWidth: 0 },
  end: { textAlign: 'right' },
  toEnd: { alignItems: 'flex-end' },
  text: { fontSize: 14, lineHeight: 20, color: palette.textHeading },
  figure: { fontSize: type.input.fontSize, lineHeight: 22, fontVariant: ['tabular-nums'] },
  plain: { fontSize: 14, lineHeight: 20 },
  fixed: { color: palette.textMuted },
  empty: { color: palette.textPlaceholder },
  problem: { fontFamily: fontFamily.bodyMedium, fontSize: 12, lineHeight: 16, color: palette.error },
  spoken: { position: 'absolute', opacity: 0 },
  entry: { flex: 1, minWidth: 0, gap: 4 },
  input: { width: '100%', minHeight: TEXT_LINE, padding: 0, fontFamily: type.input.fontFamily, fontSize: type.input.fontSize, lineHeight: TEXT_LINE, color: palette.textHeading, outlineWidth: 0 },
  strong: { fontFamily: fontFamily.bodySemiBold },
  grow: { flex: 1 },
  check: { width: 22, height: 22, alignItems: 'center', justifyContent: 'center', borderRadius: radius.md / 2, borderWidth: 1, borderColor: palette.borderStrong, backgroundColor: palette.surface },
  checkOn: { backgroundColor: palette.brand, borderColor: palette.brand },
  tick: { fontSize: 14, lineHeight: 18, color: palette.onBrand },
  switch: { width: 44, height: 26, borderRadius: radius.full, backgroundColor: colors.latte300 },
  switchOn: { backgroundColor: palette.brand },
  knob: { position: 'absolute', left: 3, top: 3, width: 20, height: 20, borderRadius: radius.full, backgroundColor: palette.surface, boxShadow: '0 1px 3px rgba(0, 0, 0, 0.25)' },
});
