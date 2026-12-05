import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

const isTextField = (el: Element | null) =>
  el instanceof HTMLTextAreaElement || (el instanceof HTMLInputElement && !['checkbox', 'radio', 'button', 'submit'].includes(el.type));

const isPhone = () => navigator.maxTouchPoints > 0 || /Android|iPhone|iPad/i.test(navigator.userAgent);

// One set of listeners for the whole app, however many pages are open: every open page used to listen and redraw on
// its own the moment a field took focus, just as the keyboard began to move.
let typing = false;
const listeners = new Set<() => void>();
let installed = false;

function install() {
  installed = true;
  let tallest = window.innerHeight;
  let width = window.innerWidth;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const check = () => {
    // A new width is a rotation or a resized window: start measuring again.
    if (window.innerWidth !== width) [width, tallest] = [window.innerWidth, 0];
    tallest = Math.max(tallest, window.innerHeight);
    const next = isTextField(document.activeElement) && (isPhone() || tallest - window.innerHeight > 120);
    if (next === typing) return;
    typing = next;
    listeners.forEach((l) => l());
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
}

function subscribe(listener: () => void) {
  if (!installed) install();
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const read = () => typing;
const never = () => () => {};
const no = () => false;

/**
 * Web only: whether a keyboard is up for a focused text field. Some phone browsers and simulators shrink the
 * page for the keyboard instead of covering it, so measuring the covered part (useWebKeyboardInset) sees nothing.
 * Here a focused field counts on a phone, or anywhere the page lost a keyboard's worth of height. Native returns false.
 */
export function useWebTyping(): boolean {
  const web = Platform.OS === 'web' && typeof window !== 'undefined';
  return useSyncExternalStore(web ? subscribe : never, web ? read : no, no);
}
