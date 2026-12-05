import type { ReactNode } from 'react';

import { Enter } from '../motion';

type Props = { index: number; /** Rows added by "Load more". */ more?: boolean; children: ReactNode };

/** Rows of a section just opened come up into place, one a little after the other. */
export function Reveal({ index, more, children }: Props) {
  const place = Math.min(index, 8);
  return (
    <Enter first from={{ y: more ? 10 : 6 }} ms={more ? 220 : 200} delay={more ? 35 * place : 40 + 30 * place}>
      {children}
    </Enter>
  );
}
