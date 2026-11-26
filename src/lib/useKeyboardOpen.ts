import { useEffect, useState } from 'react';
import { Keyboard, Platform } from 'react-native';

/**
 * Whether an on-screen keyboard is up. Native has keyboard events; the web has none, so there a focused
 * field on a touch device counts as the keyboard being open.
 */
export function useKeyboardOpen(inputFocused: boolean): boolean {
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    const ios = Platform.OS === 'ios';
    const show = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', () => setShown(true));
    const hide = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () => setShown(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  if (Platform.OS !== 'web') return shown;
  return inputFocused && typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
}
