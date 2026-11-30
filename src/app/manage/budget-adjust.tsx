import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet } from 'react-native';

import { adjustBudget, budgetHistory, getSetting, listBudgets, type Budget, type BudgetMonth } from '@/api';
import { BackButton } from '@/components/back-button';
import { Button } from '@/components/button';
import { LoadGate } from '@/components/load-gate';
import { MoneyField } from '@/components/money-field';
import { Notice } from '@/components/notice';
import { PanelHeader } from '@/components/panel-header';
import { Screen, Stack } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { cycleName, longDate } from '@/lib/calendar';
import { formatRupiah } from '@/lib/money';
import { useSubmit } from '@/lib/useSubmit';

type Data = { item: Budget; month: BudgetMonth; startDay: number };

/** Gives this cycle of a monthly budget its own amount. The next cycle returns to the budget's. */
export default function BudgetAdjustScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const load = async (): Promise<Data> => {
    const [items, months, { cycle_start_day: startDay }] = await Promise.all([listBudgets(), budgetHistory(id!), getSetting()]);
    const item = items.find((b) => b.id === id);
    const month = months.find((m) => m.current);
    if (!item || !month || item.period_type !== 'monthly_cycle') throw new Error('not found');
    return { item, month, startDay };
  };
  return (
    <LoadGate title="Adjust Budget" load={load} problem="Could not load this page. Please try again.">
      {(data) => <Form {...data} />}
    </LoadGate>
  );
}

function Form({ item, month, startDay }: Data) {
  const [amount, setAmount] = useState(String(month.amount));
  const { errors, notice, busy, submit, clear } = useSubmit('Could not adjust the budget. Please try again.');

  return (
    <Screen
      align="top"
      footer={
        <>
          {notice ? <Notice tone="error">{notice}</Notice> : null}
          <Button
            title="Save"
            loading={busy}
            onPress={() => void submit({ amount: Number(amount) > 0 ? undefined : 'Enter the budget amount' }, () => adjustBudget(item.id, Number(amount)))}
          />
          {month.adjusted ? (
            <Button title="Back to Normal Amount" variant="secondary" disabled={busy} onPress={() => void submit({}, () => adjustBudget(item.id, null))} />
          ) : null}
        </>
      }
    >
      <PanelHeader title="Adjust Budget" left={<BackButton />} />
      <Stack gap="xs">
        <ThemedText variant="headline" style={styles.center}>
          {item.target_name}
        </ThemedText>
        <ThemedText variant="caption" style={styles.center}>
          {`${cycleName(month.cycle_month, startDay)} cycle, ${longDate(month.start)} to ${longDate(month.end)}`}
        </ThemedText>
      </Stack>
      <MoneyField
        label="Budget for this cycle (Rp)"
        value={amount}
        onChange={clear('amount', setAmount)}
        error={errors.amount}
        hint={`Normally ${formatRupiah(item.amount)}. The next cycle returns to it.`}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { textAlign: 'center' },
});
