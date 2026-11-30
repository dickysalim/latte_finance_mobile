import { useState, type ReactNode } from 'react';
import { ActivityIndicator, StyleSheet } from 'react-native';

import { onPlanningChanged } from '@/api';
import { useLoaded } from '@/lib/useLoaded';
import { palette } from '@/theme';
import { AddButton } from './add-button';
import { BackButton } from './back-button';
import { Button } from './button';
import { ChoicePills } from './choice-pills';
import { Notice } from './notice';
import { PanelHeader } from './panel-header';
import { Screen } from './screen';
import { ThemedText } from './themed-text';

type Props<T> = {
  title: string;
  /** The pill at the top right; `label` is what a screen reader says. */
  add: { label: string; onPress: () => void };
  load: () => Promise<T[]>;
  /** Shown when the list is empty. */
  empty: string;
  /** Shown when the list cannot be read. */
  problem: string;
  children: (items: T[]) => ReactNode;
  /** Shows this many at first, and as many again each time the page is scrolled to its end. */
  pageSize?: number;
  /** Pills that split the list; the first is shown at first. */
  tabs?: readonly { value: string; label: string; empty: string; holds: (item: T) => boolean }[];
  /** A control above the list that narrows it, such as a month cycle picker. */
  filter?: { control: ReactNode; holds: (item: T) => boolean; empty: string };
};

/** A household page that lists planned things, with a button to add one. */
export function ListPage<T>({ title, add, load, empty, problem, children, pageSize, tabs, filter }: Props<T>) {
  const { data, failed, retry } = useLoaded(load, onPlanningChanged);
  const [shown, setShown] = useState(pageSize ?? Infinity);
  const [picked, setPicked] = useState('');
  const tab = tabs?.find((t) => t.value === picked) ?? tabs?.[0];
  const tabbed = data && tab ? data.filter(tab.holds) : data;
  const items = tabbed && filter ? tabbed.filter(filter.holds) : tabbed;
  // Counted from what is on screen, so several scroll events before the next render add one page, not several.
  const more = pageSize && items && shown < items.length ? () => setShown(shown + pageSize) : undefined;
  return (
    <Screen align="top" onEndReached={more}>
      <PanelHeader title={title} left={<BackButton />} right={<AddButton {...add} />} />
      {tabs && tab ? (
        <ChoicePills
          options={tabs}
          value={tab.value}
          onChange={(next) => {
            setPicked(next);
            setShown(pageSize ?? Infinity);
          }}
        />
      ) : null}
      {filter?.control}
      {failed ? (
        <>
          <Notice tone="error">{problem}</Notice>
          <Button title="Try again" variant="secondary" onPress={retry} />
        </>
      ) : !items ? (
        <ActivityIndicator color={palette.brand} />
      ) : items.length === 0 ? (
        <ThemedText variant="caption" style={styles.empty}>{data?.length && tab ? tab.empty : data?.length && filter ? filter.empty : empty}</ThemedText>
      ) : (
        children(items.slice(0, shown))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  empty: { textAlign: 'center' },
});
