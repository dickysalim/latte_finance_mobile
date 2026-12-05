import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { FIRST_YEAR, fromIso, monthGrid, MONTHS, toIso } from '@/lib/calendar';
import { palette, radius, spacing } from '@/theme';
import { Button } from './button';
import { ChevronIcon } from './icons';
import { Sheet } from './sheet';
import { ThemedText } from './themed-text';

type Props = {
  title: string;
  /** YYYY-MM-DD, or empty. */
  value: string;
  /** The year shown first when there is no value. */
  startYear: number;
  /** Allows days after today, such as the end of a budget. */
  future?: boolean;
  /** Days before this one cannot be picked. */
  min?: string;
  /** A day is only chosen first, then confirmed with a button saying this. */
  confirm?: (value: string) => string;
  /** Months read as three letters, as on the Config pages. */
  short?: boolean;
  onPick: (value: string) => void;
  onClose: () => void;
};

/** How far ahead `future` reaches. */
const YEARS_AHEAD = 50;

/** A calendar in a bottom sheet. Days after today cannot be picked unless `future` is set. Tap the month or the year to jump. */
export function DatePicker({ title, value, startYear, future = false, min, confirm, short, onPick, onClose }: Props) {
  const [chosenDay, setChosenDay] = useState(value);
  const today = new Date();
  const chosen = fromIso(value);
  const [shown, setShown] = useState({ year: chosen?.year ?? startYear, month: chosen?.month ?? today.getMonth() });
  const [view, setView] = useState<'days' | 'months' | 'years'>('days');
  const names = short ? MONTHS.map((name) => name.slice(0, 3)) : MONTHS;
  const last = future ? new Date(today.getFullYear() + YEARS_AHEAD, 11, 31) : today;
  const max = toIso({ year: last.getFullYear(), month: last.getMonth(), day: last.getDate() });

  const step = (by: number) => {
    const at = new Date(shown.year, shown.month + by, 1);
    if (at.getFullYear() >= FIRST_YEAR && at <= last) setShown({ year: at.getFullYear(), month: at.getMonth() });
  };
  const years = Array.from({ length: last.getFullYear() - FIRST_YEAR + 1 }, (_, i) => last.getFullYear() - i);

  return (
    <Sheet title={title} onClose={onClose}>
      <View style={styles.head}>
        <Arrow label="Previous month" direction="left" onPress={() => step(-1)} />
        <Chip label={`Month: ${MONTHS[shown.month]}`} text={names[shown.month]!} on={view === 'months'} onPress={() => setView(view === 'months' ? 'days' : 'months')} />
        <Chip label={`Year: ${shown.year}`} text={String(shown.year)} on={view === 'years'} onPress={() => setView(view === 'years' ? 'days' : 'years')} />
        <Arrow label="Next month" direction="right" onPress={() => step(1)} />
      </View>

      <View style={styles.body}>
        {view === 'days' ? (
          <>
            <View style={styles.week}>
              {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
                <ThemedText key={d} variant="caption" style={styles.weekday}>
                  {d}
                </ThemedText>
              ))}
            </View>
            {monthGrid(shown.year, shown.month).map((week, w) => (
              <View key={w} style={styles.week}>
                {week.map((day, i) => {
                  if (!day) return <View key={i} style={styles.day} />;
                  const iso = toIso({ ...shown, day });
                  const off = iso > max || (!!min && iso < min);
                  const on = iso === chosenDay;
                  return (
                    <Pressable
                      key={i}
                      accessibilityRole="button"
                      accessibilityLabel={`${day} ${MONTHS[shown.month]} ${shown.year}`}
                      accessibilityState={{ selected: on, disabled: off }}
                      disabled={off}
                      onPress={() => (confirm ? setChosenDay(iso) : onPick(iso))}
                      style={[styles.day, on && styles.on]}
                    >
                      <ThemedText style={[off && styles.offText, on && styles.onText]}>{day}</ThemedText>
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </>
        ) : (
          <ScrollView contentContainerStyle={styles.grid}>
            {view === 'months'
              ? names.map((name, month) => (
                  <Cell key={name} label={name} on={month === shown.month} onPress={() => { setShown((s) => ({ ...s, month })); setView('days'); }} />
                ))
              : // The year being shown leads the list, so no scrolling is needed to find the years near it.
                [...years.filter((y) => y <= shown.year), ...years.filter((y) => y > shown.year).reverse()].map((year) => (
                  <Cell key={year} label={String(year)} on={year === shown.year} onPress={() => { setShown((s) => ({ ...s, year })); setView('months'); }} />
                ))}
          </ScrollView>
        )}
      </View>
      {confirm ? <Button title={confirm(chosenDay)} disabled={!chosenDay} onPress={() => onPick(chosenDay)} /> : null}
    </Sheet>
  );
}

function Arrow({ label, direction, onPress }: { label: string; direction: 'left' | 'right'; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={8} style={styles.arrow}>
      <ChevronIcon color={palette.textHeading} direction={direction} />
    </Pressable>
  );
}

function Chip({ label, text, on, onPress }: { label: string; text: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={[styles.chip, on && styles.chipOn]}>
      <ThemedText variant="bodyStrong">{text}</ThemedText>
    </Pressable>
  );
}

function Cell({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: on }} onPress={onPress} style={[styles.cell, on && styles.on]}>
      <ThemedText style={on && styles.onText}>{label}</ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  arrow: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: radius.full, borderWidth: 1, borderColor: palette.borderStrong },
  chip: { flex: 1, alignItems: 'center', paddingVertical: spacing.sm, borderRadius: radius.full, backgroundColor: palette.surfacePressed },
  chipOn: { backgroundColor: palette.appBorder },
  // Fixed, so the sheet does not jump when the month has more weeks or the view changes.
  body: { height: 280 },
  week: { flexDirection: 'row' },
  weekday: { flex: 1, textAlign: 'center' },
  day: { flex: 1, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: radius.full },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: '33.33%', alignItems: 'center', paddingVertical: spacing.md, borderRadius: radius.full },
  on: { backgroundColor: palette.brand },
  onText: { color: palette.onBrand },
  offText: { color: palette.textPlaceholder },
});
