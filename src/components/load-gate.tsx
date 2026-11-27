import type { ReactNode } from 'react';
import { ActivityIndicator } from 'react-native';

import { useLoaded } from '@/lib/useLoaded';
import { palette } from '@/theme';
import { BackButton } from './back-button';
import { Notice } from './notice';
import { PanelHeader } from './panel-header';
import { Screen } from './screen';

type Props<T> = {
  title: string;
  load: () => Promise<T>;
  problem: string;
  children: (data: T) => ReactNode;
};

/** Reads what a form needs, then mounts it, so its fields start from the saved values. */
export function LoadGate<T>({ title, load, problem, children }: Props<T>) {
  const { data, failed } = useLoaded(load);
  if (data !== null) return children(data);
  return (
    <Screen align="top">
      <PanelHeader title={title} left={<BackButton />} />
      {failed ? <Notice tone="error">{problem}</Notice> : <ActivityIndicator color={palette.brand} />}
    </Screen>
  );
}
