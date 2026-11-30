import { useKeyboardOpen } from './useKeyboardOpen';
import { useWebTyping } from './useWebTyping';

/** Whether a keyboard is up, on native or web: what is pinned to the bottom leaves meanwhile. */
export function useTyping(): boolean {
  const nativeKeyboard = useKeyboardOpen(false);
  const webTyping = useWebTyping();
  return nativeKeyboard || webTyping;
}
