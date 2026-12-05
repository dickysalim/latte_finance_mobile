import { StyleSheet, View } from 'react-native';

import { cycleMonth, cycleName, daysOn, longDate, monthsOn } from '@/lib/calendar';
import { palette } from '@/theme';
import { AmountLine } from '../accounts/lines';
import { ListLine } from '../form/choose';
import { DateLine } from '../form/date-line';
import { ThemedText } from '../themed-text';

export type BudgetDates = { start: string; end: string; spent: string; startMonth: string; endMonth: string };

/**
 * A monthly budget is set by cycle, each named after the month it ends in, and kept here by the month it starts in.
 * An empty end month means no end.
 */
export function useCycleDates(startDay: number, today: string, saved?: { start_date: string; end_date: string | null }) {
  const monthOf = (date: string) => cycleMonth(date, startDay).slice(0, 7);
  const nearby = Array.from({ length: 25 }, (_, i) => monthsOn(`${monthOf(today)}-01`, i - 12, 1).slice(0, 7));
  const all = [...new Set([...nearby, saved && monthOf(saved.start_date), saved?.end_date && monthOf(saved.end_date)].filter((m): m is string => !!m))].sort();
  return {
    monthOf,
    months: all.map((m) => ({ id: m, label: cycleName(m, startDay) })),
    cycleStart: (month: string) => monthsOn(`${month}-01`, 0, startDay),
    cycleEnd: (month: string) => daysOn(monthsOn(`${month}-01`, 1, startDay), -1),
  };
}

type Props = {
  range: boolean;
  dates: ReturnType<typeof useCycleDates>;
  draft: BudgetDates;
  edit: (key: keyof BudgetDates, field: string) => (value: string) => void;
  errors: Record<string, string | undefined>;
  changed?: (key: keyof BudgetDates) => boolean;
};

/** The lines that say when a budget counts: its dates and what was spent before, or its first and last cycle. */
export function CycleLines({ range, dates, draft, edit, errors, changed }: Props) {
  if (range) {
    return (
      <View>
        <DateLine short label="Start date" value={draft.start} onChange={edit('start', 'start_date')} error={errors.start_date} changed={changed?.('start')} future />
        <View style={styles.divided}>
          <DateLine short label="End date" value={draft.end} onChange={edit('end', 'end_date')} error={errors.end_date} changed={changed?.('end')} future />
        </View>
        <View style={styles.divided}>
          <AmountLine label="Already spent" value={draft.spent} onChange={edit('spent', 'paid_offset')} error={errors.paid_offset} changed={changed?.('spent')} guide="Optional" />
        </View>
      </View>
    );
  }
  return (
    <View>
      <ListLine label="Start cycle" title="Choose Month" options={dates.months} value={draft.startMonth} onChange={edit('startMonth', 'start_date')} changed={changed?.('startMonth')} />
      <View style={styles.divided}>
        <ListLine label="End cycle" title="Choose Month" options={[{ id: '', label: 'No end' }, ...dates.months]} value={draft.endMonth} onChange={edit('endMonth', 'end_date')} changed={changed?.('endMonth')} />
      </View>
      <ThemedText variant="caption" style={styles.note}>
        {errors.start_date ?? errors.end_date ?? `From ${longDate(dates.cycleStart(draft.startMonth))}. ${draft.endMonth ? `Until ${longDate(dates.cycleEnd(draft.endMonth))}.` : 'Repeats until you end it.'}`}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  divided: { borderTopWidth: 1, borderTopColor: palette.border },
  note: { paddingHorizontal: 16, paddingBottom: 10 },
});
