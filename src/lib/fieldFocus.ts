import { createContext, useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';

/** A text field tells its screen here that it has focus. Outside a screen nothing listens. */
export const FieldFocusContext = createContext<(focused: boolean) => void>(() => {});

/**
 * Native only: whether a text field has focus. Focus comes before the keyboard events, so what is stuck to the
 * bottom can leave before the keyboard starts moving it. The web does the same in useWebTyping.
 */
export function useFieldFocus(keyboardShown: boolean) {
  const [focused, setFocused] = useState(false);
  const [wasShown, setWasShown] = useState(keyboardShown);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // The keyboard can close, or a focused field disappear, without a blur.
  if (wasShown !== keyboardShown) {
    setWasShown(keyboardShown);
    if (!keyboardShown) setFocused(false);
  }

  const report = useCallback((next: boolean) => {
    if (Platform.OS === 'web') return;
    clearTimeout(timer.current);
    // Leaving waits a moment, so moving from one field to the next does not flash the buttons.
    if (next) setFocused(true);
    else timer.current = setTimeout(() => setFocused(false), 50);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);

  return [focused, report] as const;
}
