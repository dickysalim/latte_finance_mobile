import { useEffect, useState } from 'react';

import { loadMuted, saveMuted } from '@/api';
import { setMuted } from './sound';

/** King Sol's sound switch, remembered on this device. */
export function useMute() {
  const [muted, set] = useState(false);
  useEffect(() => {
    void loadMuted().then((value) => {
      setMuted(value);
      set(value);
    });
  }, []);
  const toggle = () => {
    setMuted(!muted);
    set(!muted);
    void saveMuted(!muted);
  };
  return [muted, toggle] as const;
}
