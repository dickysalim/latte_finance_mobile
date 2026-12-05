import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

/**
 * Web only: how much of the page the on-screen keyboard covers. Mobile browsers lay the keyboard over
 * the page without resizing it, so the page has to make room itself, then bring the focused field into view.
 * The page is moved once, after the keyboard settles: reacting to every viewport event made it jerk.
 * Native returns 0: KeyboardAvoidingView does the work there.
 */
export function useWebKeyboardInset(): number {
  const [inset, setInset] = useState(0);

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const view = typeof window === 'undefined' ? undefined : window.visualViewport;
    if (!view) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let covered = 0;

    const settle = () => {
      clearTimeout(timer);
      // Waits for the keyboard and the new padding to settle.
      timer = setTimeout(() => {
        if (!covered) return;
        // iOS also pans the page to show the field; undo that so the header stays put.
        if (window.scrollY || view.offsetTop) window.scrollTo(0, 0);
        reveal(document.activeElement, view.height);
      }, 120);
    };
    const measure = () => {
      const hidden = Math.round(document.documentElement.clientHeight - view.height);
      // Small differences are the browser's own bars, not a keyboard.
      const next = hidden > 120 ? hidden : 0;
      // The viewport also reports every pan and swipe: only a keyboard that changed moves the page.
      if (next === covered) return;
      covered = next;
      setInset(next);
      settle();
    };

    view.addEventListener('resize', measure);
    view.addEventListener('scroll', measure);
    document.addEventListener('focusin', settle);
    return () => {
      clearTimeout(timer);
      view.removeEventListener('resize', measure);
      view.removeEventListener('scroll', measure);
      document.removeEventListener('focusin', settle);
    };
  }, []);

  return inset;
}

/**
 * Scrolls a hidden field into view, in its own scroll view only. scrollIntoView would also move the whole
 * page, and it re-centres a field that is already in sight.
 */
export function reveal(field: Element | null, visibleHeight: number) {
  if (!(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement)) return;
  let scroller = field.parentElement;
  while (scroller && !(scroller.scrollHeight > scroller.clientHeight && /auto|scroll/.test(getComputedStyle(scroller).overflowY))) {
    scroller = scroller.parentElement;
  }
  // No scroll view around it (the chat box): the padding alone keeps it above the keyboard.
  if (!scroller || scroller === document.body || scroller === document.documentElement) return;
  const box = field.getBoundingClientRect();
  const frame = scroller.getBoundingClientRect();
  const top = Math.max(frame.top, 0);
  const bottom = Math.min(frame.bottom, visibleHeight);
  if (box.top >= top && box.bottom <= bottom) return;
  scroller.scrollTop += box.top + box.height / 2 - (top + bottom) / 2;
}
