import { useState, type ReactNode } from 'react';
import { ActivityIndicator } from 'react-native';

import { onPlanningChanged } from '@/api';
import { useLoaded } from '@/lib/useLoaded';
import { palette } from '@/theme';
import { BackButton } from './back-button';
import { Button } from './button';
import { Notice } from './notice';
import { PanelHeader } from './panel-header';
import { Screen } from './screen';
import { ThemedText } from './themed-text';

type Props<T> = {
  title: string;
  add: { title: string; onPress: () => void };
  load: () => Promise<T[]>;
  /** Shown when the list is empty. */
  empty: string;
  /** Shown when the list cannot be read. */
  problem: string;
  children: (items: T[]) => ReactNode;
  /** Shows this many at first, and as many again each time the page is scrolled to its end. */
  pageSize?: number;
};

/** A Household page that lists planned things, with a button to add one. */
export function ListPage<T>({ title, add, load, empty, problem, children, pageSize }: Props<T>) {
  const { data, failed, retry } = useLoaded(load, onPlanningChanged);
  const [shown, setShown] = useState(pageSize ?? Infinity);
  // Counted from what is on screen, so several scroll events before the next render add one page, not several.
  const more = pageSize && data && shown < data.length ? () => setShown(shown + pageSize) : undefined;
  return (
    <Screen align="top" onEndReached={more}>
      <PanelHeader title={title} left={<BackButton />} />
      <Button title={add.title} variant="secondary" onPress={add.onPress} />
      {failed ? (
        <>
          <Notice tone="error">{problem}</Notice>
          <Button title="Try again" variant="secondary" onPress={retry} />
        </>
      ) : !data ? (
        <ActivityIndicator color={palette.brand} />
      ) : data.length === 0 ? (
        <ThemedText variant="caption">{empty}</ThemedText>
      ) : (
        children(data.slice(0, shown))
      )}
    </Screen>
  );
}
