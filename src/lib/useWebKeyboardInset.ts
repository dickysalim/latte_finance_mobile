import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

/**
 * Web only: how much of the page the on-screen keyboard covers. Mobile browsers lay the keyboard over
 * the page without resizing it, so the page has to make room itself, then bring the focused field into view.
 * Native returns 0: KeyboardAvoidingView does the work there.
 */
export function useWebKeyboardInset(): number {
  const [inset, setInset] = useState(0);

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const view = typeof window === 'undefined' ? undefined : window.visualViewport;
    if (!view) return;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const reveal = () => {
      clearTimeout(timer);
      // Waits for the keyboard and the new padding to settle.
      timer = setTimeout(() => {
        const field = document.activeElement;
        if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) field.scrollIntoView({ block: 'center' });
      }, 120);
    };
    const measure = () => {
      const covered = Math.round(document.documentElement.clientHeight - view.height);
      // Small differences are the browser's own bars, not a keyboard.
      const next = covered > 120 ? covered : 0;
      setInset(next);
      if (next) {
        // iOS also pans the page to show the field; undo that so the header stays put.
        window.scrollTo(0, 0);
        reveal();
      }
    };

    view.addEventListener('resize', measure);
    view.addEventListener('scroll', measure);
    document.addEventListener('focusin', reveal);
    return () => {
      clearTimeout(timer);
      view.removeEventListener('resize', measure);
      view.removeEventListener('scroll', measure);
      document.removeEventListener('focusin', reveal);
    };
  }, []);

  return inset;
}
