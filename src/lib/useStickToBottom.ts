import { useEffect, type RefObject } from 'react';

import { web } from './webMotion';

/**
 * Web only: when a scroll view changes height (the keyboard, a taller message), what was above its bottom edge
 * stays there. This runs before each new height is painted, so the content moves with the edge, not after it.
 */
export function useStickToBottom(scroller: RefObject<unknown>) {
  useEffect(() => {
    if (!web) return;
    const ref = scroller.current as (HTMLElement & { getScrollableNode?: () => HTMLElement }) | null;
    const node = ref?.getScrollableNode?.() ?? ref;
    if (!node?.addEventListener || typeof ResizeObserver === 'undefined') return;
    const distance = () => node.scrollHeight - node.clientHeight - node.scrollTop;
    let below = distance();
    let height = node.clientHeight;
    const read = () => {
      // A scroll heard while the height is changing would count the change itself as scrolling.
      if (node.clientHeight === height) below = Math.max(0, distance());
    };
    const observer = new ResizeObserver(() => {
      height = node.clientHeight;
      node.scrollTop = node.scrollHeight - height - below;
    });
    node.addEventListener('scroll', read, { passive: true });
    observer.observe(node);
    return () => {
      observer.disconnect();
      node.removeEventListener('scroll', read);
    };
  }, [scroller]);
}
