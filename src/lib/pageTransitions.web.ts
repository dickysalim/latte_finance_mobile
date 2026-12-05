import type { useRouter } from 'expo-router';

import { motion } from '@/theme';

import { dropKeyboard } from './phoneKeyboard';

type Router = ReturnType<typeof useRouter>;

/**
 * Page and tab slides on web, run by the browser (View Transitions API) instead of React Navigation.
 *
 * React Navigation animates on the JS thread on web, so a slide stutters whenever the new screen is still rendering
 * or loading. Here the browser takes a picture of the old page, the navigation runs, and the browser slides the old
 * picture out and the live new page in on the compositor, so the slide stays smooth however busy JS is.
 *
 * Calls made before the browser has taken the old picture run together in one transition. Reading navigation state
 * (canGoBack, canDismiss) while a call is waiting runs it at once, without a slide. A move made while a slide is still
 * running waits for it to end: starting a new one would cut the running slide short, which shows as a jump.
 *
 * Browsers without the API keep React Navigation's own slide: see `pageTransitionsOn`.
 */

type Transition = { ready: Promise<void>; finished: Promise<void>; updateCallbackDone: Promise<void>; skipTransition: () => void };
type ViewTransitionDocument = Document & { startViewTransition?: (update: () => Promise<void>) => Transition };

// Absent while the page is built without a browser.
const doc = typeof document !== 'undefined' ? (document as ViewTransitionDocument) : null;
export const pageTransitionsOn = !!doc?.startViewTransition;

type Kind = 'forward' | 'back' | 'navigate';
type Batch = { calls: (() => void)[]; classes: string[]; vt?: Transition };

const skip = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || doc!.visibilityState !== 'visible';

/** Which tab a path is, or -1 outside the tabs. Same order as the nav bar. */
const TABS = ['/', '/accounts', '/solms', '/report', '/config'];
const tabOf = (path: string) => TABS.indexOf(path);

/** Classes on <html> that pick the slide in the CSS below. */
function classesFor(kind: Kind, from: string, to: string | null): string[] {
  const a = tabOf(from);
  const b = to === null ? -1 : tabOf(to);
  // The nav bar stays still only between two tabs; otherwise it moves with its page.
  if (kind === 'navigate' && a >= 0 && b >= 0) return [b > a ? 'vt-tab-next' : 'vt-tab-prev', 'vt-keepnav'];
  return [kind === 'back' ? 'vt-back' : 'vt-forward'];
}

const ALL = ['vt-forward', 'vt-back', 'vt-tab-next', 'vt-tab-prev', 'vt-keepnav'];
const setClasses = (classes: string[]) => {
  const list = doc!.documentElement.classList;
  list.remove(...ALL);
  list.add(...classes);
};

/** Resolves once the navigation has reached the page (first DOM change, plus a little for follow-up renders). */
function settled() {
  return new Promise<void>((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      observer.disconnect();
      clearTimeout(cap);
      setTimeout(resolve, 32);
    };
    // King Sol redraws every frame: his changes do not mean the next page has arrived.
    const observer = new MutationObserver((changes) => {
      if (changes.some((change) => !(change.target as Element).closest?.('.ks'))) finish();
    });
    observer.observe(doc!.getElementById('root') ?? doc!.body, { childList: true, subtree: true, attributes: true });
    const cap = setTimeout(finish, 300);
  });
}

let batch: Batch | null = null;
let current: Transition | null = null;
/** Until this time, a popstate is the router's own history sync, not the user pressing back. */
let programmaticUntil = 0;
let lastPath = '';

function flush(b: Batch) {
  if (batch === b) batch = null;
  dropKeyboard();
  programmaticUntil = performance.now() + 1000;
  for (const call of b.calls.splice(0)) call();
}

function start(classes: string[], update: () => Promise<void>) {
  setClasses(classes);
  const vt = doc!.startViewTransition!(update);
  current = vt;
  // A skipped transition rejects these; skipping is expected (a newer navigation or a state read), not an error.
  vt.ready.catch(() => {});
  vt.updateCallbackDone.catch(() => {});
  vt.finished
    .catch(() => {})
    .finally(() => {
      lastPath = location.pathname;
      if (current === vt) {
        current = null;
        doc!.documentElement.classList.remove(...ALL);
      }
    });
  return vt;
}

/** A hidden or throttled page may not render for a long time: after this long the navigation runs without a slide. */
const MAX_WAIT_MS = 1000;

/** Runs `go` once the running slide, if any, has ended. */
function afterCurrent(go: () => void) {
  if (!current) return go();
  current.finished.catch(() => {}).finally(go);
}

function run(kind: Kind, to: string | null, call: () => void) {
  if (!pageTransitionsOn || skip()) return call();
  const classes = classesFor(kind, location.pathname, to);
  if (batch) {
    // Not pictured yet: join the waiting transition; the last call decides the slide.
    batch.calls.push(call);
    batch.classes = classes;
    // Classes change a running slide too: only once this one has begun.
    if (batch.vt) setClasses(classes);
    return;
  }
  const b: Batch = { calls: [call], classes };
  batch = b;
  afterCurrent(() => {
    if (batch !== b) return;
    b.vt = start(b.classes, async () => {
      flush(b);
      await settled();
    });
  });
  setTimeout(() => batch === b && runWaiting(), MAX_WAIT_MS);
}

/** Runs waiting calls now (no slide), so a state read right after a navigation sees its result. */
function runWaiting() {
  const b = batch;
  if (!b) return;
  flush(b);
  b.vt?.skipTransition();
}

const pathOf = (href: unknown): string | null =>
  typeof href === 'string' ? href.split(/[?#]/)[0]! : typeof (href as { pathname?: unknown })?.pathname === 'string' ? (href as { pathname: string }).pathname : null;

/** The router with every move wrapped in a slide. */
export function withSlides(router: Router): Router {
  if (!pageTransitionsOn) return router;
  return {
    ...router,
    push: (href, options) => run('forward', pathOf(href), () => router.push(href, options)),
    replace: (href, options) => run('forward', pathOf(href), () => router.replace(href, options)),
    navigate: (href, options) => run('navigate', pathOf(href), () => router.navigate(href, options)),
    back: () => run('back', null, () => router.back()),
    dismiss: (count) => run('back', null, () => router.dismiss(count)),
    dismissAll: () => run('back', null, () => router.dismissAll()),
    dismissTo: (href, options) => run('back', pathOf(href), () => router.dismissTo(href, options)),
    canGoBack: () => (runWaiting(), router.canGoBack()),
    canDismiss: () => (runWaiting(), router.canDismiss()),
  };
}

/** For the nav bar, which moves between tabs without the router. */
export const slideToTab = (to: string, call: () => void) => run('navigate', to, call);

// The same timings React Navigation was given (lib/transitions): ease in and out for pages, ease out for tabs.
const CSS = `
::view-transition-old(root), ::view-transition-new(root) {
  animation-duration: ${motion.slow - 80}ms; animation-timing-function: cubic-bezier(0.65, 0, 0.35, 1);
  animation-fill-mode: both; mix-blend-mode: normal;
}
html.vt-tab-next::view-transition-old(root), html.vt-tab-next::view-transition-new(root),
html.vt-tab-prev::view-transition-old(root), html.vt-tab-prev::view-transition-new(root) {
  animation-duration: ${motion.base}ms; animation-timing-function: cubic-bezier(0.33, 1, 0.68, 1);
}
html.vt-forward::view-transition-old(root) { animation-name: vt-shift-left; }
html.vt-forward::view-transition-new(root) { animation-name: vt-from-right; }
html.vt-back::view-transition-old(root) { animation-name: vt-to-right; z-index: 1; }
html.vt-back::view-transition-new(root) { animation-name: vt-shift-from-left; }
html.vt-tab-next::view-transition-old(root) { animation-name: vt-to-left; }
html.vt-tab-next::view-transition-new(root) { animation-name: vt-from-right; }
html.vt-tab-prev::view-transition-old(root) { animation-name: vt-to-right; }
html.vt-tab-prev::view-transition-new(root) { animation-name: vt-from-left; }
html.vt-keepnav [data-vt="navbar"] { view-transition-name: navbar; }
::view-transition-group(navbar) { animation: none; z-index: 2; }
::view-transition-old(navbar) { animation: none; opacity: 0; }
::view-transition-new(navbar) { animation: none; }
@keyframes vt-from-right { from { transform: translateX(100%); } }
@keyframes vt-from-left { from { transform: translateX(-100%); } }
@keyframes vt-to-right { to { transform: translateX(100%); } }
@keyframes vt-to-left { to { transform: translateX(-100%); } }
@keyframes vt-shift-left { to { transform: translateX(-30%); } }
@keyframes vt-shift-from-left { from { transform: translateX(-30%); } }
`;

export function installPageTransitions() {
  if (!pageTransitionsOn) return;
  const style = doc!.createElement('style');
  style.textContent = CSS;
  doc!.head.appendChild(style);
  lastPath = location.pathname;

  // Browser back and the Android back button: hold the router's popstate handling until the old page is pictured,
  // then hand it the same event. Skipped when the browser already animated it (iOS swipe back) and for the
  // router's own history.go() syncs.
  const ours = new WeakSet<Event>();
  window.addEventListener(
    'popstate',
    (e: PopStateEvent & { hasUAVisualTransition?: boolean }) => {
      if (ours.has(e)) return;
      const from = lastPath;
      lastPath = location.pathname;
      if (e.hasUAVisualTransition || performance.now() < programmaticUntil || skip()) return;
      e.stopImmediatePropagation();
      runWaiting();
      let handed = false;
      const handOver = () => {
        if (handed) return;
        handed = true;
        dropKeyboard();
        const again = new PopStateEvent('popstate', { state: e.state });
        ours.add(again);
        window.dispatchEvent(again);
      };
      const to = location.pathname;
      let vt: Transition | undefined;
      afterCurrent(() => {
        if (handed) return;
        vt = start(classesFor('back', from, to), async () => {
          handOver();
          await settled();
        });
      });
      setTimeout(() => {
        if (handed) return;
        handOver();
        vt?.skipTransition();
      }, MAX_WAIT_MS);
    },
    true,
  );
}
