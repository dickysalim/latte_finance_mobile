import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

/** False while another page lies over this one. */
export function useScreenFocused() {
  const [focused, setFocused] = useState(true);
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );
  return focused;
}
