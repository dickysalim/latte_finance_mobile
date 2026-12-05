import { useEffect, useState } from 'react';

import { useScreenFocused } from './useScreenFocused';

export type Settle<T> = {
  idOf: (item: T) => string;
  /** 'open' until something finishes it, such as 'settled' or 'finished'. */
  stateOf: (item: T) => string;
  /** How full its bar is. */
  ratioOf: (item: T) => number;
  /** How long a freshly finished one stays where it was, in milliseconds. */
  hold: number;
};

export type Settled = {
  /** What to draw it as. */
  state: string;
  /** What it is still sorted and filed as. */
  place: string;
  ratio: number;
  /** Its stamp is landing right now. */
  stamping: boolean;
};

type Known = Map<string, { state: string; ratio: number }>;

/**
 * A payment is made on another page. Back on the list, what it changed is shown happening: the bar grows from where it
 * was, the stamp lands where the item stands, and only then does it travel to its new place.
 */
export function useSettling<T>(items: T[] | null, settle: Settle<T> | undefined) {
  const focused = useScreenFocused();
  const [known, setKnown] = useState<Known | null>(null);
  const snapshot = (list: T[]): Known => new Map(list.map((i) => [settle!.idOf(i), { state: settle!.stateOf(i), ratio: settle!.ratioOf(i) }]));
  if (settle && items && !known) setKnown(snapshot(items));

  const was = (item: T) => (settle ? known?.get(settle.idOf(item)) : undefined);
  const finishing = (item: T) => was(item)?.state === 'open' && settle!.stateOf(item) !== 'open';
  const changed = !!settle && !!items && !!known && items.some((i) => was(i)?.state !== settle.stateOf(i) || was(i)?.ratio !== settle.ratioOf(i));
  const wait = items && settle && items.some(finishing) ? settle.hold : 900;

  useEffect(() => {
    if (!focused || !changed) return;
    const moved = setTimeout(() => setKnown(snapshot(items!)), wait);
    return () => clearTimeout(moved);
    // `items` stands for what it holds: a new list is a new reading.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focused, changed, items, wait]);

  return (item: T): Settled => {
    if (!settle) return { state: 'open', place: 'open', ratio: 0, stamping: false };
    const before = was(item);
    const now = settle.stateOf(item);
    const moving = finishing(item);
    // Unseen, it keeps its old look: the change happens in front of the person.
    return {
      state: !focused && before ? before.state : now,
      place: moving ? before!.state : now,
      ratio: !focused && before ? before.ratio : settle.ratioOf(item),
      stamping: moving && focused,
    };
  };
}
