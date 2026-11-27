import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

const isTextField = (el: Element | null) =>
  el instanceof HTMLTextAreaElement || (el instanceof HTMLInputElement && !['checkbox', 'radio', 'button', 'submit'].includes(el.type));

const isPhone = () => navigator.maxTouchPoints > 0 || /Android|iPhone|iPad/i.test(navigator.userAgent);

/**
 * Web only: whether a keyboard is up for a focused text field. Some phone browsers and simulators shrink the
 * page for the keyboard instead of covering it, so measuring the covered part (useWebKeyboardInset) sees nothing.
 * Here a focused field counts on a phone, or anywhere the page lost a keyboard's worth of height. Native returns false.
 */
export function useWebTyping(): boolean {
  const [typing, setTyping] = useState(false);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    let tallest = window.innerHeight;
    let width = window.innerWidth;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const check = () => {
      // A new width is a rotation or a resized window: start measuring again.
      if (window.innerWidth !== width) [width, tallest] = [window.innerWidth, 0];
      tallest = Math.max(tallest, window.innerHeight);
      setTyping(isTextField(document.activeElement) && (isPhone() || tallest - window.innerHeight > 120));
    };
    // Focus is read at once, so the buttons leave before the keyboard starts to move them.
    // Leaving waits a moment, so moving from one field to the next does not flash them.
    const now = () => {
      clearTimeout(timer);
      check();
    };
    const later = () => {
      clearTimeout(timer);
      timer = setTimeout(check, 50);
    };

    document.addEventListener('focusin', now);
    document.addEventListener('focusout', later);
    window.addEventListener('resize', later);
    later();
    return () => {
      clearTimeout(timer);
      document.removeEventListener('focusin', now);
      document.removeEventListener('focusout', later);
      window.removeEventListener('resize', later);
    };
  }, []);

  return typing;
}
