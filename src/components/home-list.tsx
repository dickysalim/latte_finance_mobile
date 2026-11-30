import { type Href } from 'expo-router';
import type { ReactNode } from 'react';

import { onAccountsChanged, onPlanningChanged } from '@/api';
import { useLoaded } from '@/lib/useLoaded';
import { HomeBox, HomeSection } from './home-section';

// Home shows the first few; "See more" opens the page with all of them.
const SHOWN = 3;

type Props<T> = {
  title: string;
  more: Href;
  load: () => Promise<T[]>;
  empty: string;
  hint: string;
  /** No panel when there is nothing to list, nor while still loading. */
  hideWhenEmpty?: boolean;
  /** Changing it reads again. */
  reloadKey?: string;
  children: (item: T) => ReactNode;
};

/** A payment, a new transaction or an edit of a planned thing can each change a panel. */
function subscribe(listener: () => void) {
  const stops = [onPlanningChanged(listener), onAccountsChanged(listener)];
  return () => stops.forEach((stop) => stop());
}

/** A Home panel listing a few planned things. */
export function HomeList<T>({ title, more, load, empty, hint, hideWhenEmpty, reloadKey, children }: Props<T>) {
  const { data, failed } = useLoaded(load, subscribe, reloadKey);
  if (!data?.length) {
    if (hideWhenEmpty && !failed) return null;
    return (
      <HomeSection
        title={title}
        more={more}
        emptyTitle={failed ? 'Could not load them' : data ? empty : 'Loading…'}
        emptyHint={failed ? 'Open the app again to retry.' : hint}
      />
    );
  }
  return (
    <HomeBox title={title} more={more}>
      {data.slice(0, SHOWN).map(children)}
    </HomeBox>
  );
}
