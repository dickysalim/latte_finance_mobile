import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { onPlanningChanged } from '@/api';
import { useLoaded } from '@/lib/useLoaded';
import { useSettling, type Settle, type Settled } from '@/lib/useSettling';
import { BackButton } from './back-button';
import { ChoicePills } from './choice-pills';
import { Fab } from './fab';
import { PanelHeader } from './panel-header';
import { Screen } from './screen';
import { SlideIn } from './plans/slide-in';
import { SkeletonRows, StateCard } from './state-card';

type Props<T> = {
  title: string;
  /** The round + at the bottom right; `label` is what a screen reader says. */
  add: { label: string; onPress: () => void };
  load: () => Promise<T[]>;
  /** Shown when the list is empty. */
  empty: string;
  /** Shown when the list cannot be read. */
  problem: string;
  children: (items: T[], settled: (item: T) => Settled) => ReactNode;
  /** Pills that split the list; the first is shown at first. `place` is where a settling item is still filed. */
  tabs?: readonly { value: string; label: string; empty: string; holds: (item: T, place: string) => boolean }[];
  /** A control above the list that narrows it, such as a month cycle picker. */
  filter?: { control: ReactNode; holds: (item: T) => boolean; empty: string; /** Where the picked part stands, so what is under it slides in from that side. */ at?: string };
  /** What the shown items come to, above them. */
  totals?: (items: T[], tab: string) => ReactNode;
  /** Items that finish are stamped where they stand, then move below the others. */
  settle?: Settle<T>;
};

/** A household page that lists planned things, with a round button to add one. */
export function ListPage<T>({ title, add, load, empty, problem, children, tabs, filter, totals, settle }: Props<T>) {
  const { data, failed, retry } = useLoaded(load, onPlanningChanged, '', `list:${title}`);
  const settled = useSettling(data, settle);
  const [picked, setPicked] = useState('');
  const tab = tabs?.find((t) => t.value === picked) ?? tabs?.[0];
  const tabbed = data && tab ? data.filter((i) => tab.holds(i, settled(i).place)) : data;
  const narrowed = tabbed && filter ? tabbed.filter(filter.holds) : tabbed;
  const items = narrowed && settle ? [...narrowed].sort((a, b) => Number(settled(a).place !== 'open') - Number(settled(b).place !== 'open')) : narrowed;
  return (
    <Screen align="top" floating={<Fab {...add} />}>
      <PanelHeader title={title} left={<BackButton />} />
      <View style={styles.page}>
        {tabs && tab ? <ChoicePills options={tabs} value={tab.value} equal onChange={setPicked} /> : null}
        {filter?.control}
        {failed ? (
          <StateCard title={problem} text="Check the connection and try again." onRetry={retry} />
        ) : !items ? (
          <SkeletonRows height={72} />
        ) : (
          <SlideIn at={filter?.at ?? ''}>
            {items.length === 0 ? (
              <StateCard title={data?.length && tab ? tab.empty : data?.length && filter ? filter.empty : empty} />
            ) : (
              <>
                {totals?.(items, tab?.value ?? '')}
                {children(items, settled)}
              </>
            )}
          </SlideIn>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  page: { gap: 10 },
});
