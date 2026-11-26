import { useEffect, useState } from 'react';
import { useRouter, type Href } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { listAccounts, onAccountsChanged, type Account, type AccountType } from '@/api';
import { AccountCard } from '@/components/account-card';
import { AppScreen } from '@/components/app-screen';
import { Pager } from '@/components/pager';
import { PanelHeader } from '@/components/panel-header';
import { ThemedText } from '@/components/themed-text';
import { fontFamily, palette, radius, spacing } from '@/theme';

const TABS: { type: AccountType; label: string; empty: string }[] = [
  { type: 'bank_account', label: 'Balance', empty: 'No bank accounts yet' },
  { type: 'credit_card', label: 'Credit Card', empty: 'No credit cards yet' },
  { type: 'saving_account', label: 'Saving', empty: 'No saving accounts yet' },
];

const PAGE_SIZE = 20;

/** Accounts (stories 14-17): one tab per account type, each listing its accounts, 20 to a page. */
export default function AccountsScreen() {
  const router = useRouter();
  const [tab, setTab] = useState<AccountType>('bank_account');
  const [accounts, setAccounts] = useState<Account[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [page, setPage] = useState(0);

  useEffect(() => {
    let alive = true;
    listAccounts()
      .then((list) => alive && (setAccounts(list), setFailed(false)))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [attempt]);

  useEffect(() => onAccountsChanged(() => setAttempt((n) => n + 1)), []);

  const current = TABS.find((t) => t.type === tab)!;
  const shown = (accounts ?? []).filter((a) => a.type === tab);
  const pages = Math.ceil(shown.length / PAGE_SIZE);
  // A refresh can leave fewer pages than the one we were on.
  const at = Math.max(0, Math.min(page, pages - 1));

  return (
    <AppScreen>
      <PanelHeader
        title="Accounts"
        right={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add Account"
            onPress={() => router.push(`/account-new?type=${tab}` as Href)}
            style={({ pressed }) => [styles.add, pressed && styles.addPressed]}
          >
            <View style={styles.plus}>
              <View style={styles.plusH} />
              <View style={styles.plusV} />
            </View>
            <ThemedText style={styles.addText}>Add</ThemedText>
          </Pressable>
        }
      />

      <View style={styles.tabs} accessibilityRole="tablist">
        {TABS.map((t) => {
          const selected = t.type === tab;
          return (
            <Pressable
              key={t.type}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              onPress={() => {
                setTab(t.type);
                setPage(0);
              }}
              style={[styles.tab, selected && styles.tabOn]}
            >
              <ThemedText style={[styles.tabText, selected && styles.tabTextOn]}>{t.label}</ThemedText>
            </Pressable>
          );
        })}
      </View>

      {failed ? (
        <View style={styles.state}>
          <ThemedText variant="bodyStrong">Could not load your accounts</ThemedText>
          <Pressable accessibilityRole="button" onPress={() => setAttempt((n) => n + 1)}>
            <ThemedText style={styles.retry}>Try again</ThemedText>
          </Pressable>
        </View>
      ) : accounts === null ? (
        <View style={styles.state}>
          <ActivityIndicator color={palette.brand} />
        </View>
      ) : shown.length === 0 ? (
        <View style={styles.state}>
          <ThemedText variant="bodyStrong">{current.empty}</ThemedText>
        </View>
      ) : (
        <View style={styles.list}>
          {shown.slice(at * PAGE_SIZE, (at + 1) * PAGE_SIZE).map((a) => (
            <AccountCard key={a.id} account={a} onPress={() => router.push(`/account-edit?id=${a.id}` as Href)} />
          ))}
          <Pager page={at} pages={pages} onChange={setPage} />
        </View>
      )}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  add: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    height: 40,
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    backgroundColor: palette.brand,
    boxShadow: '0 3px 8px rgba(63, 98, 18, 0.3)',
  },
  addPressed: { opacity: 0.8 },
  addText: { fontFamily: fontFamily.bodyMedium, fontSize: 15, color: palette.onBrand },
  // Two bars, so the plus is centred exactly (a text glyph sits off-centre).
  plus: { width: 14, height: 14, alignItems: 'center', justifyContent: 'center' },
  plusH: { position: 'absolute', width: 14, height: 2.5, borderRadius: 2, backgroundColor: palette.onBrand },
  plusV: { position: 'absolute', width: 2.5, height: 14, borderRadius: 2, backgroundColor: palette.onBrand },
  tabs: {
    flexDirection: 'row',
    padding: 4,
    gap: 4,
    borderRadius: radius.full,
    backgroundColor: palette.appBorder,
  },
  tab: { flex: 1, alignItems: 'center', paddingVertical: spacing.sm, borderRadius: radius.full },
  tabOn: { backgroundColor: palette.surface, boxShadow: '0 1px 4px rgba(0, 0, 0, 0.12)' },
  tabText: { fontFamily: fontFamily.bodyMedium, fontSize: 14, color: palette.textMuted },
  tabTextOn: { color: palette.textHeading },
  list: { gap: spacing.md },
  state: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xl },
  retry: { fontFamily: fontFamily.bodyMedium, fontSize: 14, color: palette.brand },
});
