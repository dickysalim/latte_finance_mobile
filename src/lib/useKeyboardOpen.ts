import { useEffect, useState } from 'react';
import { Keyboard, Platform } from 'react-native';

/**
 * Whether an on-screen keyboard is up. Native has keyboard events; the web has none, so there a focused
 * field on a touch device counts as the keyboard being open.
 */
export function useKeyboardOpen(inputFocused: boolean): boolean {
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (Platform.OS === 'web') {
      // The app's own keyboard (lib/phoneKeyboard.web.ts) says when it starts to slide, so what moves with it starts
      // in the same frame. Focus alone runs ahead of it on closing: the keyboard waits a moment after a blur.
      const follow = (e: Event) => setShown((e as CustomEvent<boolean>).detail);
      window.addEventListener(KEYBOARD_EVENT, follow);
      return () => window.removeEventListener(KEYBOARD_EVENT, follow);
    }
    const ios = Platform.OS === 'ios';
    const show = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', () => setShown(true));
    const hide = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () => setShown(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  if (Platform.OS !== 'web') return shown;
  return shown || (inputFocused && typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0);
}

/** Sent on window by the web keyboard as it opens (detail true) and closes (false). */
export const KEYBOARD_EVENT = 'phonekeyboard';
