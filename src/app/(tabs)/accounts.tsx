import { type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { listAccounts, onAccountsChanged, type AccountType } from '@/api';
import { AccountRow } from '@/components/accounts/account-row';
import { TotalCard } from '@/components/accounts/total-card';
import { AppScreen } from '@/components/app-screen';
import { Fab } from '@/components/fab';
import { Enter, Glide } from '@/components/motion';
import { Pager } from '@/components/pager';
import { SkeletonRows, StateCard } from '@/components/state-card';
import { ThemedText } from '@/components/themed-text';
import { selectionFeel } from '@/lib/haptics';
import { useLoaded } from '@/lib/useLoaded';
import { useRouter } from '@/lib/useRouter';
import { floatingRow, fontFamily, palette, radius } from '@/theme';

const TABS: { type: AccountType; label: string; empty: string }[] = [
  { type: 'bank_account', label: 'Balance', empty: 'No bank accounts yet' },
  { type: 'credit_card', label: 'Credit Card', empty: 'No credit cards yet' },
  { type: 'saving_account', label: 'Saving', empty: 'No saving accounts yet' },
];

const PAGE_SIZE = 20;

/** Accounts (stories 14-17): one tab per account type, what it comes to, and its accounts on one card, 20 to a page. */
export default function AccountsScreen() {
  const router = useRouter();
  const [tab, setTab] = useState<AccountType>('bank_account');
  const [page, setPage] = useState(0);
  const { data: accounts, failed, retry } = useLoaded(listAccounts, onAccountsChanged, '', 'accounts');

  // Which side the next list comes from: a later tab or page from the right.
  const [side, setSide] = useState(1);
  const [wide, setWide] = useState(0);
  const picked = TABS.findIndex((t) => t.type === tab);
  const each = Math.max(0, (wide - 8 - 8) / TABS.length);
  const current = TABS.find((t) => t.type === tab)!;
  const shown = (accounts ?? []).filter((a) => a.type === tab);
  const pages = Math.ceil(shown.length / PAGE_SIZE);
  // A refresh can leave fewer pages than the one we were on.
  const at = Math.max(0, Math.min(page, pages - 1));

  return (
    <AppScreen floating={<Fab label="Add Account" onPress={() => router.push(`/account-new?type=${tab}` as Href)} />}>
      <View style={styles.page}>
        <ThemedText style={styles.title} accessibilityRole="header">
          Accounts
        </ThemedText>
        <View style={styles.tabs} accessibilityRole="tablist" onLayout={(e) => setWide(e.nativeEvent.layout.width)}>
          {wide ? <Glide x={picked * (each + 4)} ms={200} style={[styles.glide, { width: each }]} /> : null}
          {TABS.map((t) => {
            const selected = t.type === tab;
            return (
              <Pressable
                key={t.type}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                onPress={() => {
                  if (selected) return;
                  selectionFeel();
                  setSide(TABS.indexOf(t) > picked ? 1 : -1);
                  setTab(t.type);
                  setPage(0);
                }}
                style={[styles.tab, !wide && selected && styles.tabOn]}
              >
                <ThemedText style={[styles.tabText, selected && styles.tabTextOn]}>{t.label}</ThemedText>
              </Pressable>
            );
          })}
        </View>

        {failed ? (
          <StateCard title="Could not load your accounts" text="Check the connection and try again." onRetry={retry} />
        ) : accounts === null ? (
          <>
            <View style={styles.waiting} />
            <SkeletonRows height={66} />
          </>
        ) : shown.length === 0 ? (
          <StateCard title={current.empty} text="Tap + to add one." />
        ) : (
          <>
            <Enter on={tab} from={{ y: 4 }} ms={220}>
              <TotalCard key={tab} type={tab} accounts={shown} />
            </Enter>
            <Enter on={`${tab}:${at}`} from={{ x: 18 * side }} ms={220} style={styles.list}>
              <View style={styles.clip}>
                {shown.slice(at * PAGE_SIZE, (at + 1) * PAGE_SIZE).map((a, i) => (
                  <View key={a.id} style={i > 0 && styles.divided}>
                    <AccountRow account={a} onPress={() => router.push(`/account-edit?id=${a.id}` as Href)} />
                  </View>
                ))}
              </View>
            </Enter>
            <Pager
              page={at}
              pages={pages}
              onChange={(next) => {
                setSide(next > at ? 1 : -1);
                setPage(next);
              }}
            />
          </>
        )}
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  page: { gap: 10 },
  title: { fontFamily: fontFamily.headingSemiBold, fontSize: 20, lineHeight: 26, color: palette.textHeading, paddingVertical: 7, marginBottom: 4 },
  tabs: { flexDirection: 'row', gap: 4, padding: 4, borderRadius: radius.full, backgroundColor: palette.surfacePressed },
  tab: { flex: 1, height: 34, alignItems: 'center', justifyContent: 'center', borderRadius: radius.full },
  glide: { position: 'absolute', left: 4, top: 4, height: 34, borderRadius: radius.full, backgroundColor: palette.surface, boxShadow: '0 1px 4px rgba(0, 0, 0, 0.12)' },
  tabOn: { backgroundColor: palette.surface, boxShadow: '0 1px 4px rgba(0, 0, 0, 0.12)' },
  tabText: { fontFamily: fontFamily.bodyMedium, fontSize: 13, color: palette.textHint },
  tabTextOn: { color: palette.textHeading },
  waiting: { ...floatingRow, borderRadius: radius.card, height: 74 },
  list: { ...floatingRow, borderRadius: radius.card },
  clip: { borderRadius: radius.card, overflow: 'hidden' },
  divided: { borderTopWidth: 1, borderTopColor: palette.surfacePressed },
});
