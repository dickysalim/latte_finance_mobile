import { loadMuted } from '@/api';
import { playTick, setMuted } from './sound';
import { reveal } from './useWebKeyboardInset';
import { KEYBOARD_EVENT } from './useKeyboardOpen';
import { KEYBOARD_EASE, KEYBOARD_MS } from './webMotion';

/**
 * The web app's own keyboard on touch screens, in place of the browser's and its bar of arrows. It works on
 * whatever field has focus, so fields need nothing of their own. Passwords keep the system keyboard.
 * Plain DOM rather than React: a key must answer the instant it is touched.
 */

type Field = HTMLInputElement | HTMLTextAreaElement;
type Page = 'abc' | '123' | 'sym';
type Shift = 'off' | 'once' | 'lock';
type Act = 'shift' | 'back' | 'space' | 'return' | 'abc' | '123' | 'sym' | 'hide';

const TYPES = ['', 'text', 'search', 'email', 'url', 'tel'];
const SLIDE = `transform ${KEYBOARD_MS}ms ${KEYBOARD_EASE}`;

const letters = (row: string) => row.split('');
const PAGES: Record<Page, [string[], string[], string[]]> = {
  abc: [letters('qwertyuiop'), letters('asdfghjkl'), letters('zxcvbnm')],
  '123': [letters('1234567890'), ['-', '/', ':', ';', '(', ')', '$', '&', '@', '"'], ['.', ',', '?', '!', "'"]],
  sym: [['[', ']', '{', '}', '#', '%', '^', '*', '+', '='], ['_', '\\', '|', '~', '<', '>', '€', '£', '¥', '•'], ['.', ',', '?', '!', "'"]],
};

// Sizes measured from the iPhone's own keyboard on a 393pt wide screen. A unit of key width is a tenth of a row.
const CSS = `
.lk,.lk-pop{--frame:#d3d5db;--edge:rgba(255,255,255,.7);--key:#fff;--down:#c4c7cf;--pop:rgba(255,255,255,.92);--ink:#000;
  color:var(--ink);font-family:-apple-system,system-ui,Roboto,sans-serif}
@media (prefers-color-scheme:dark){.lk,.lk-pop{--frame:#1f1f1f;--edge:rgba(255,255,255,.14);--key:#434343;--down:#6b6b6b;--pop:rgba(96,96,96,.9);--ink:#fff}}
.lk{position:fixed;left:0;right:0;bottom:0;z-index:2147483646;box-sizing:border-box;padding:19px 0 max(46px,calc(env(safe-area-inset-bottom) + 32px));
  background:var(--frame);border-radius:14px 14px 0 0;box-shadow:inset 0 1px 0 var(--edge);touch-action:none;user-select:none;-webkit-user-select:none;
  contain:layout style;will-change:transform;
  -webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;transform:translateY(100%);visibility:hidden}
.lk-rows{max-width:600px;margin:0 auto;padding:0 3.4px}
.lk-row{display:flex;justify-content:center;height:54px}
.lk-k{flex:none;min-width:0;display:flex;padding:5.5px 3.2px;box-sizing:border-box}
.lk-f{flex:1;display:flex;align-items:center;justify-content:center;border-radius:8.5px;background:var(--key);font-size:23px;line-height:1;pointer-events:none}
.lk-low .lk-char .lk-f{font-size:25px;padding-bottom:3px;box-sizing:border-box}
.lk-fn .lk-f,.lk-ret .lk-f{font-size:17px}
.lk-k.lk-down .lk-f{background:var(--down)}
.lk-go .lk-f{background:#0a84ff;color:#fff}
.lk-cursor .lk-f{color:transparent}
.lk-cursor .lk-f svg{opacity:0}
.lk-hide{position:absolute;right:18px;bottom:max(7px,calc(env(safe-area-inset-bottom) - 9px));width:48px;height:32px;display:flex;align-items:center;justify-content:center}
.lk-pop{position:fixed;left:0;top:0;visibility:hidden;will-change:transform;contain:layout style;z-index:2147483647;height:65px;display:flex;align-items:center;justify-content:center;pointer-events:none;
  border-radius:13px;background:var(--pop);box-shadow:0 2px 10px rgba(0,0,0,.28),inset 0 0 0 .5px var(--edge);font-size:34px}
@media (max-height:500px){.lk-row{height:40px}.lk-k{padding:3px 3.2px}.lk{padding:8px 0}.lk-hide{display:none}}
`;

const ICON = {
  shift: (filled: boolean, lock: boolean) =>
    `<svg width="22" height="22" viewBox="0 0 24 24" fill="${filled ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M12 3 3 12h5v${lock ? 5 : 8}h8v${lock ? -5 : -8}h5z"/>${lock ? '<path d="M8 20h8v2H8z" fill="currentColor"/>' : ''}</svg>`,
  back: '<svg width="24" height="20" viewBox="0 0 24 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="M8 2h13a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H8l-7-8zM11 7l6 6M17 7l-6 6"/></svg>',
  enter: '<svg width="22" height="18" viewBox="0 0 22 18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" opacity=".6"><path d="M20 2v5a3 3 0 0 1-3 3H3M7 5l-5 5 5 5"/></svg>',
  hide: '<svg width="26" height="22" viewBox="0 0 26 22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="22" height="12" rx="2"/><path d="M6 6h.1M10 6h.1M16 6h.1M20 6h.1M8 10h10M9 17l4 3 4-3"/></svg>',
};

let field: Field | null = null;
let open = false;
let page: Page = 'abc';
let shift: Shift = 'off';
let shiftTapped = 0;
let spaced = 0;
let root: HTMLDivElement;
let rows: HTMLDivElement;
let closing: ReturnType<typeof setTimeout> | undefined;
let leaving: ReturnType<typeof setTimeout> | undefined;
let revealing: ReturnType<typeof setTimeout> | undefined;
let settling: ReturnType<typeof setTimeout> | undefined;
/** How far the page is shrunk for the keyboard now, in px. */
let lifted = 0;
/** What rides up with the keyboard on the page in sight, and how far it was sent. */
let rider: { el: HTMLElement; by: number } | null = null;

/** Parts of pages that move with the keyboard (followKeyboard), each with how much of its own bottom gap the keyboard may cover. */
const riders = new Map<HTMLElement, number>();

type Touch = {
  cell: HTMLElement;
  x: number;
  pop?: HTMLElement;
  /** Where the key under the finger is, read once for each key. */
  box?: { cell: HTMLElement; rect: DOMRect };
  timers: ReturnType<typeof setTimeout>[];
  /** Space held down: dragging moves the cursor. */
  cursor?: boolean;
  /** Began on shift or a page key: sliding to a letter types it and comes back. */
  from?: { page: Page; shift: Shift };
  /** Shift held while a letter was typed. */
  used?: boolean;
};
const touches = new Map<number, Touch>();

const heldShift = () => [...touches.values()].find((t) => t.cell.dataset.act === 'shift');

const eligible = (el: unknown): el is Field =>
  (el instanceof HTMLTextAreaElement || (el instanceof HTMLInputElement && TYPES.includes(el.getAttribute('type') ?? ''))) &&
  !el.readOnly &&
  !el.disabled &&
  !el.dataset.lkSecret;

/** Tells the browser to keep its keyboard away. Done before the field is ever touched. */
function claim(el: Element) {
  if (el instanceof HTMLInputElement && el.type === 'password') {
    // Revealing it later turns it into a text field: it stays with the system keyboard.
    el.dataset.lkSecret = '1';
    return;
  }
  if (!eligible(el)) return;
  const mode = el.getAttribute('inputmode');
  if (mode === 'none') return;
  el.dataset.lkMode = el.getAttribute('type') === 'email' || mode === 'email' ? 'email' : (mode ?? el.getAttribute('type') ?? '');
  // An email field does not say where its cursor is, so it becomes a plain one.
  if (el.getAttribute('type') === 'email') el.setAttribute('type', 'text');
  el.setAttribute('inputmode', 'none');
}

// ---- Writing into the field ----

const caret = (el: Field) => [el.selectionStart ?? el.value.length, el.selectionEnd ?? el.value.length] as const;

/** Edits the way typing does, so the app hears it and the field keeps its cursor in sight. */
function write(text: string) {
  const el = field;
  if (!el) return;
  const [start, end] = caret(el);
  if (el.maxLength >= 0 && el.value.length - (end - start) + text.length > el.maxLength) return;
  if (document.execCommand('insertText', false, text)) return;
  replace(el, start, end, text);
}

function erase(word = false) {
  const el = field;
  if (!el) return;
  let [start] = caret(el);
  const [, end] = caret(el);
  if (start === end) {
    if (!start) return;
    if (word) {
      const before = el.value.slice(0, start);
      start = before.length - (/\S*\s*$/.exec(before)?.[0].length ?? 1);
      el.setSelectionRange(start, end);
    } else if (document.execCommand('delete')) return;
    else start -= /[\uD800-\uDBFF][\uDC00-\uDFFF]$/.test(el.value.slice(0, start)) ? 2 : 1;
  }
  if (el.selectionStart !== el.selectionEnd && document.execCommand('delete')) return;
  replace(el, start, end, '');
}

/** For a browser without editing commands. */
function replace(el: Field, start: number, end: number, text: string) {
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(el, el.value.slice(0, start) + text + el.value.slice(end));
  el.setSelectionRange(start + text.length, start + text.length);
  el.dispatchEvent(new Event('input', { bubbles: true }));
}

function enter() {
  const el = field;
  if (!el) return;
  const asked = new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true, cancelable: true });
  // The field's own handler sends or submits and says so; otherwise a long field takes a new line.
  if (el.dispatchEvent(asked) && el instanceof HTMLTextAreaElement) write('\n');
}

function moveCursor(by: number) {
  const el = field;
  if (!el) return;
  const [start] = caret(el);
  const to = Math.max(0, Math.min(el.value.length, start + by));
  el.setSelectionRange(to, to);
}

/** Capital letters come by themselves where the field asks for them. */
function autoShift() {
  if (!field || shift === 'lock' || heldShift()) return;
  const rule = field.getAttribute('autocapitalize') ?? 'sentences';
  const before = field.value.slice(0, caret(field)[0]);
  const plain = ['none', 'off'].includes(rule) || ['email', 'url', 'search'].includes(field.dataset.lkMode ?? '');
  const up = !plain && (rule === 'characters' || before === '' || (rule === 'words' ? /\s$/ : /([.!?]\s+|\n)$/).test(before));
  setShift(up ? 'once' : 'off');
}

// ---- Drawing the keys ----

/** Every key starts as a copy of this one. */
let blank: HTMLLabelElement | undefined;

function key(face: string, { act, char, units = 1, kind = '', name }: { act?: Act; char?: string; units?: number; kind?: string; name?: string }) {
  // A label around a hidden switch: on iPhone, a real tap on it is the only way a page gets the tap you feel.
  if (!blank) {
    blank = document.createElement('label');
    blank.innerHTML = `<input type="checkbox" switch tabindex="-1" style="display:none"><span class="lk-f"></span>`;
  }
  const cell = blank.cloneNode(true) as HTMLLabelElement;
  cell.className = `lk-k ${kind || (char ? 'lk-char' : '')}`;
  cell.style.width = `${units * 10}%`;
  if (act) cell.dataset.act = act;
  if (char) cell.dataset.char = char;
  cell.setAttribute('aria-label', name ?? char ?? act ?? '');
  const shown = cell.lastElementChild as HTMLElement;
  if (face.startsWith('<')) shown.innerHTML = face;
  else shown.textContent = face;
  return cell;
}

function row(...cells: (HTMLElement | number)[]) {
  const el = document.createElement('div');
  el.className = 'lk-row';
  for (const cell of cells) {
    if (typeof cell !== 'number') el.appendChild(cell);
    else {
      const gap = document.createElement('div');
      gap.style.width = `${cell * 10}%`;
      el.appendChild(gap);
    }
  }
  return el;
}

const returnName = () => {
  const hint = field?.getAttribute('enterkeyhint');
  return hint && hint !== 'enter' ? hint : 'return';
};

function draw() {
  const upper = page === 'abc' && shift !== 'off';
  const chars = (list: string[], units = 1) => list.map((c) => key(upper ? c.toUpperCase() : c, { char: upper ? c.toUpperCase() : c, units }));
  const [top, middle, low] = PAGES[page];
  const left =
    page === 'abc'
      ? key(ICON.shift(shift !== 'off', shift === 'lock'), { act: 'shift', kind: 'lk-fn', units: 1.3, name: 'Shift' })
      : key(page === '123' ? '#+=' : '123', { act: page === '123' ? 'sym' : '123', kind: 'lk-fn', units: 1.3 });
  const back = key(ICON.back, { act: 'back', kind: 'lk-fn', units: 1.3, name: 'Delete' });
  const email = field?.dataset.lkMode === 'email';
  const name = returnName();
  rows.className = `lk-rows ${page === 'abc' && !upper ? 'lk-low' : ''}`;
  rows.replaceChildren(
    row(...chars(top)),
    page === 'abc' ? row(0.5, ...chars(middle), 0.5) : row(...chars(middle)),
    row(left, 0.19, ...chars(low, page === 'abc' ? 1 : 1.4), 0.19, back),
    row(
      key(page === 'abc' ? '123' : 'ABC', { act: page === 'abc' ? '123' : 'abc', kind: 'lk-fn', units: 2.5 }),
      key('', { act: 'space', units: email ? 3 : 5, name: 'Space' }),
      ...(email ? [key('@', { char: '@' }), key('.', { char: '.' })] : []),
      key(name === 'return' ? ICON.enter : name, { act: 'return', kind: `lk-ret ${name === 'return' ? '' : 'lk-go'}`, units: 2.5, name }),
    ),
  );
  // Fingers still down stay on the key that took the old one's place.
  for (const t of touches.values()) {
    const act = t.cell.dataset.act;
    if (act === 'shift') t.cell = rows.querySelector<HTMLElement>('[data-act="shift"]') ?? t.cell;
    if (act === 'space') t.cell = rows.querySelector<HTMLElement>('[data-act="space"]') ?? t.cell;
  }
}

function setShift(next: Shift) {
  if (next === shift) return;
  shift = next;
  if (page === 'abc') relabel();
}

/** Changes the letters where they are: a finger resting on a key keeps its element. */
function relabel() {
  const upper = shift !== 'off';
  rows.className = `lk-rows ${upper ? '' : 'lk-low'}`;
  for (const cell of rows.querySelectorAll<HTMLElement>('[data-char]')) {
    const c = cell.dataset.char!;
    if (!/^[a-z]$/i.test(c)) continue;
    cell.dataset.char = upper ? c.toUpperCase() : c.toLowerCase();
    cell.querySelector('span')!.textContent = cell.dataset.char;
  }
  const key = rows.querySelector<HTMLElement>('[data-act="shift"]');
  if (!key) return;
  key.querySelector('span')!.innerHTML = ICON.shift(upper, shift === 'lock');
}

function setPage(next: Page) {
  page = next;
  draw();
}

/** Magnified letters not in use. They stay on the page, so showing one costs no new element. */
const spare: HTMLElement[] = [];

/** The magnified letter above a finger. */
function pop(cell: HTMLElement) {
  const box = cell.lastElementChild!.getBoundingClientRect();
  const width = box.width + 24;
  const left = Math.max(3, Math.min(window.innerWidth - width - 3, box.left - 12));
  let el = spare.pop();
  if (!el) {
    el = document.createElement('div');
    el.className = 'lk-pop';
    // Not inside the keyboard: its sliding would move what is fixed within it.
    document.documentElement.appendChild(el);
  }
  el.textContent = cell.dataset.char!;
  el.style.cssText = `visibility:visible;width:${width}px;transform:translate3d(${left}px,${box.top - 68}px,0)`;
  return el;
}

function unpop(el: HTMLElement) {
  el.style.visibility = 'hidden';
  spare.push(el);
}

// ---- Touch ----

function press(t: Touch, cell: HTMLElement) {
  t.cell = cell;
  cell.classList.add('lk-down');
  if (cell.dataset.char) t.pop = pop(cell);
}

function lift(t: Touch) {
  t.cell.classList.remove('lk-down');
  if (t.pop) unpop(t.pop);
  t.pop = undefined;
}

function stop(t: Touch) {
  t.timers.forEach(clearTimeout);
  t.timers = [];
}

/** What a key does when the finger leaves it. */
function commit(t: Touch) {
  const { char, act } = t.cell.dataset;
  if (char) {
    write(char);
    spaced = 0;
    if (page !== 'abc' && char === "'") setPage('abc');
    if (t.from) {
      setPage(t.from.page);
      shift = t.from.shift;
      relabel();
    }
    const held = heldShift();
    if (held) held.used = true;
    else if (page === 'abc' && shift === 'once') setShift('off');
    autoShift();
  } else if (act === 'space' && !t.cursor) {
    const el = field;
    const [start] = el ? caret(el) : [0];
    // Two quick spaces make a full stop.
    if (el && Date.now() - spaced < 600 && /[^\s.!?,:;] $/.test(el.value.slice(0, start))) {
      erase();
      write('. ');
      spaced = 0;
    } else {
      write(' ');
      spaced = Date.now();
    }
    if (page !== 'abc') setPage('abc');
    autoShift();
  } else if (act === 'return') {
    enter();
    // The app may empty the field in answer.
    setTimeout(autoShift, 50);
  } else if (act === 'hide') {
    field?.blur();
  }
}

/** The next finger is down before the last one is up: the earlier key counts now, so letters keep their order. */
function flush() {
  for (const [id, t] of touches) {
    if (!t.cell.dataset.char && t.cell.dataset.act !== 'space') continue;
    stop(t);
    lift(t);
    touches.delete(id);
    commit(t);
  }
}

function down(e: PointerEvent) {
  const cell = (e.target as Element).closest<HTMLElement>('.lk-k, .lk-hide');
  if (!cell) return;
  // Heard and felt first: writing the earlier key makes the app redraw.
  playTick();
  navigator.vibrate?.(8);
  flush();
  const t: Touch = { cell, x: e.clientX, timers: [] };
  touches.set(e.pointerId, t);
  press(t, cell);
  const act = cell.dataset.act as Act | undefined;
  if (act === 'back') {
    erase();
    autoShift();
    let n = 0;
    const again = () => {
      n += 1;
      const word = n > 20;
      erase(word);
      playTick();
      autoShift();
      t.timers = [setTimeout(again, word ? 220 : 90)];
    };
    t.timers.push(setTimeout(again, 450));
  } else if (act === 'space') {
    t.timers.push(
      setTimeout(() => {
        t.cursor = true;
        rows.classList.add('lk-cursor');
      }, 350),
    );
  } else if (act === 'shift') {
    t.from = { page: 'abc', shift };
    const twice = Date.now() - shiftTapped < 300;
    shiftTapped = Date.now();
    shift = twice ? 'lock' : shift === 'off' ? 'once' : 'off';
    relabel();
  } else if (act === '123' || act === 'abc' || act === 'sym') {
    const from = { page, shift };
    setPage(act);
    // The page changed under the finger: it now rests on the key in the same place.
    const here = (document.elementFromPoint(e.clientX, e.clientY) as Element | null)?.closest<HTMLElement>('.lk-k');
    if (here) t.cell = here;
    t.from = from;
  }
}

function move(e: PointerEvent) {
  const t = touches.get(e.pointerId);
  if (!t) return;
  if (t.cursor) {
    const steps = Math.trunc((e.clientX - t.x) / 9);
    if (steps) {
      t.x += steps * 9;
      moveCursor(steps);
    }
    return;
  }
  // Most moves stay on the same key: no need to ask the page what is under the finger.
  if (t.box?.cell !== t.cell) t.box = { cell: t.cell, rect: t.cell.getBoundingClientRect() };
  const { left, right, top, bottom } = t.box.rect;
  if (e.clientX > left && e.clientX < right && e.clientY > top && e.clientY < bottom) return;
  const over = (document.elementFromPoint(e.clientX, e.clientY) as Element | null)?.closest<HTMLElement>('.lk-k');
  if (!over || over === t.cell) return;
  const was = t.cell.dataset.act;
  const sliding = !!t.cell.dataset.char || (!!t.from && !!over.dataset.char);
  if (!sliding || was === 'back' || !over.dataset.char) return;
  stop(t);
  lift(t);
  press(t, over);
}

function up(e: PointerEvent) {
  const t = touches.get(e.pointerId);
  if (!t) return;
  touches.delete(e.pointerId);
  stop(t);
  const popped = t.pop;
  t.pop = undefined;
  lift(t);
  // A quick tap still shows its letter for a moment.
  if (popped) setTimeout(() => unpop(popped), 60);
  rows.classList.remove('lk-cursor');
  if (e.type === 'pointercancel') return;
  const act = t.cell.dataset.act;
  // Shift held while letters were typed lets go of capitals with it.
  if (t.from && act === 'shift') {
    if ((t.used || Date.now() - shiftTapped > 350) && shift !== 'lock') setShift('off');
    return;
  }
  commit(t);
}

// ---- Showing and hiding ----

/**
 * The page ends where the keyboard begins. Changed in one step, never animated: a page whose height changes on every
 * frame is laid out again on every frame, which phones cannot keep up with. While the keyboard slides, what has to
 * move with it (followKeyboard) is moved by the GPU; the page itself changes size once, out of sight under the keyboard.
 */
function fit(height: number) {
  lifted = height;
  document.body.style.setProperty('height', height ? `calc(100% - ${height}px)` : '100%', 'important');
}

/** Moves the rider, sliding with the keyboard or at once. */
function carry(el: HTMLElement, y: number, slide: boolean) {
  el.style.transition = slide ? SLIDE : 'none';
  el.style.transform = y ? `translateY(${y}px)` : '';
}

/** The rider on the page in sight: pages behind it are not drawn. */
function riderInSight(): [HTMLElement, number] | undefined {
  for (const entry of riders) if (entry[0].isConnected && entry[0].getClientRects().length) return entry;
  return undefined;
}

/**
 * Part of a page that moves up with the keyboard, the way a chat box does, instead of being covered. `overlap` is how
 * much of the gap under it the keyboard may cover: the page then shrinks by that much less. Returns the way to stop.
 */
export function followKeyboard(el: HTMLElement, overlap: number): () => void {
  riders.set(el, overlap);
  return () => {
    riders.delete(el);
    if (rider?.el === el) rider = null;
  };
}

function show(el: Field) {
  clearTimeout(closing);
  const mode = el.dataset.lkMode ?? '';
  const changed = el !== field;
  field = el;
  if (changed) {
    page = ['numeric', 'decimal', 'tel'].includes(mode) ? '123' : 'abc';
    shift = 'off';
    spaced = 0;
    draw();
    autoShift();
  }
  if (!open) {
    open = true;
    root.style.visibility = 'visible';
    root.style.transform = 'translateY(0)';
    const found = riderInSight();
    const by = root.offsetHeight - (found?.[1] ?? 0);
    if (rider && rider.el !== found?.[0]) carry(rider.el, 0, false);
    rider = found ? { el: found[0], by } : null;
    if (rider) carry(rider.el, -by, true);
    // Once the keyboard is up, the page takes its new size and the rider its place in it, in the same frame.
    clearTimeout(settling);
    settling = setTimeout(() => {
      fit(by);
      if (rider) carry(rider.el, 0, false);
    }, KEYBOARD_MS);
    tell(true);
  }
  clearTimeout(revealing);
  revealing = setTimeout(() => reveal(field, window.innerHeight - root.offsetHeight), KEYBOARD_MS + 20);
}

function hide() {
  if (!open) return;
  open = false;
  field = null;
  for (const t of touches.values()) {
    stop(t);
    lift(t);
  }
  touches.clear();
  clearTimeout(settling);
  root.style.transform = 'translateY(100%)';
  if (lifted) {
    // The page is full height again at once, under the keyboard; the rider starts from where it was shown.
    const by = lifted;
    fit(0);
    if (rider) {
      carry(rider.el, -by, false);
      void rider.el.offsetHeight;
    }
  }
  if (rider) carry(rider.el, 0, true);
  tell(false);
  closing = setTimeout(closed, KEYBOARD_MS + 10);
}

const tell = (up: boolean) => window.dispatchEvent(new CustomEvent(KEYBOARD_EVENT, { detail: up }));

function closed() {
  root.style.visibility = 'hidden';
  if (rider) rider.el.style.transition = '';
  rider = null;
}

/**
 * Gone at once, for a page change. The picture of the old page already holds the keyboard and slides away with it;
 * the new page starts at full height instead of growing under the slide.
 */
export function dropKeyboard() {
  if (!open) return;
  const was = field;
  root.style.transition = 'none';
  const riding = rider?.el;
  hide();
  if (riding) carry(riding, 0, false);
  clearTimeout(closing);
  clearTimeout(revealing);
  closed();
  // Applies the jump before the slides come back.
  void root.offsetHeight;
  root.style.transition = `${SLIDE}, visibility 0s`;
  was?.blur();
}

export function installPhoneKeyboard() {
  if (typeof document === 'undefined' || !navigator.maxTouchPoints || document.querySelector('.lk')) return;
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  root = document.createElement('div');
  root.className = 'lk';
  root.style.transition = `${SLIDE}, visibility 0s`;
  rows = document.createElement('div');
  const close = document.createElement('div');
  close.className = 'lk-hide';
  close.dataset.act = 'hide';
  close.setAttribute('aria-label', 'Hide keyboard');
  close.innerHTML = ICON.hide;
  close.querySelector('svg')!.style.pointerEvents = 'none';
  root.append(rows, close);
  // The body keeps its own layer for good (it holds sheets and pop-ups inside the shrunk page): making and dropping
  // it at every open and close repainted the whole page as the slide began and ended.
  document.body.style.transform = 'translateZ(0)';
  // Outside the body, which shrinks to make room.
  document.documentElement.appendChild(root);

  // Keys never take the focus from the field.
  root.addEventListener('mousedown', (e) => e.preventDefault());
  root.addEventListener('contextmenu', (e) => e.preventDefault());
  // The app's own gesture handling never hears about keys.
  for (const type of ['touchstart', 'touchmove', 'touchend', 'click']) root.addEventListener(type, (e) => e.stopPropagation());
  root.addEventListener('pointerdown', down);
  root.addEventListener('pointermove', move);
  root.addEventListener('pointerup', up);
  root.addEventListener('pointercancel', up);

  const claimAll = (el: Element) => {
    claim(el);
    el.querySelectorAll('input, textarea').forEach(claim);
  };
  claimAll(document.body);
  new MutationObserver((changes) => {
    for (const change of changes) {
      if (change.type === 'attributes') claim(change.target as Element);
      // Drawings that redraw every frame (King Sol) hold no fields.
      else change.addedNodes.forEach((node) => node instanceof HTMLElement && claimAll(node));
    }
    // A field that leaves the page while focused says nothing.
    if (open && !field?.isConnected) hide();
  }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['type', 'inputmode', 'readonly'] });

  document.addEventListener('focusin', (e) => {
    clearTimeout(leaving);
    const el = e.target as Element;
    claim(el);
    if (eligible(el)) show(el);
    else hide();
  });
  document.addEventListener('focusout', () => {
    clearTimeout(leaving);
    // Waits a moment, so moving between fields does not drop the keyboard.
    leaving = setTimeout(() => {
      if (!eligible(document.activeElement)) hide();
    }, 50);
  });
  // Moving the cursor, or the app emptying the field, can call for a capital again.
  document.addEventListener('selectionchange', () => {
    if (open && !touches.size) autoShift();
  });

  void loadMuted().then(setMuted);
}
