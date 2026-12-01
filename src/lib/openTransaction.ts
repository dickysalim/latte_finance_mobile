import { type Href } from 'expo-router';

import type { Transaction } from '@/api';
import { useRouter } from '@/lib/useRouter';

/** Opens the details of one transaction. */
export function useOpenTransaction() {
  const router = useRouter();
  return (t: Transaction) => router.push(`/transaction-detail?id=${t.id}` as Href);
}
