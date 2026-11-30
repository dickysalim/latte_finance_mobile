import { useLocalSearchParams } from 'expo-router';
import { ActivityIndicator } from 'react-native';

import { listReceiptTransactions, onAccountsChanged } from '@/api';
import { BackButton } from '@/components/back-button';
import { Button } from '@/components/button';
import { Notice } from '@/components/notice';
import { PanelHeader } from '@/components/panel-header';
import { TransactionRow } from '@/components/recent-transactions';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { formatRupiah } from '@/lib/money';
import { useLoaded } from '@/lib/useLoaded';
import { palette } from '@/theme';

/** The transactions logged from one receipt. */
export default function ReceiptTransactionsScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { data: rows, failed, retry } = useLoaded(() => listReceiptTransactions(id!), onAccountsChanged);

  return (
    <Screen align="top">
      <PanelHeader title="Receipt" left={<BackButton />} />
      {failed ? (
        <>
          <Notice tone="error">Could not load this receipt. Please try again.</Notice>
          <Button title="Try again" variant="secondary" onPress={retry} />
        </>
      ) : !rows ? (
        <ActivityIndicator color={palette.brand} />
      ) : rows.length ? (
        <>
          <ThemedText variant="caption">
            {`${rows.length} ${rows.length === 1 ? 'transaction' : 'transactions'}, total ${formatRupiah(rows.reduce((sum, t) => sum + t.amount, 0))}`}
          </ThemedText>
          {rows.map((t) => (
            <TransactionRow key={t.id} item={t} />
          ))}
        </>
      ) : (
        <ThemedText variant="caption">No transactions on this receipt.</ThemedText>
      )}
    </Screen>
  );
}
