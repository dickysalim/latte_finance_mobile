import { useEffect, useRef } from 'react';
import { View, type ViewInstance } from 'react-native';

import { ART_HEIGHT, SOL_CSS, SOL_SCRIPT, type SolOrder } from './art';

type Handle = { set: (order: SolOrder) => void; destroy: () => void };
type SolWindow = Window & { mountKingSol?: (root: HTMLElement) => Handle };

/** Puts the rig on the page the first time he is shown. */
function install(): SolWindow {
  const page = window as SolWindow;
  if (!page.mountKingSol) {
    const style = document.createElement('style');
    style.textContent = SOL_CSS;
    const script = document.createElement('script');
    script.textContent = SOL_SCRIPT;
    document.head.append(style, script);
  }
  return page;
}

/** King Sol and his box, drawn into the page. */
export function SolArt({ order }: { order: SolOrder }) {
  const host = useRef<ViewInstance>(null);
  const sol = useRef<Handle | null>(null);
  useEffect(() => {
    const node = host.current as unknown as HTMLElement | null;
    const mount = node?.append ? install().mountKingSol : undefined;
    if (!node || !mount) return;
    // A child of its own, which React leaves alone.
    const root = document.createElement('div');
    node.append(root);
    sol.current = mount(root);
    return () => {
      sol.current?.destroy();
      sol.current = null;
      root.remove();
    };
  }, []);
  useEffect(() => sol.current?.set(order), [order]);
  return <View ref={host} style={{ height: ART_HEIGHT }} />;
}
