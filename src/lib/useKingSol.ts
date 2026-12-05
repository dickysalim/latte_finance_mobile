import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useWindowDimensions } from 'react-native';

import type { Face, Mood, SolOrder } from '@/components/king-sol/art';
import { maxContentWidth } from '@/theme';
import { emphasized, parts } from './emphasis';
import { isNight } from './night';

/** His line is typed this many letters at a time, every so many ms. */
const LETTERS = 3;
const LETTER = 20;
/** The text in his box, and how many lines of it fit there. */
export const LINE = { size: 12.5, height: 17, lines: 5 };
/** What the screen's width loses to his box's margins and padding. */
const MARGINS = 54;
/** Room kept at the end of a page's last line for the mark that there is more. */
const MARK = 14;
/** How long a face is held before he goes back to listening. */
const HOLD = 4200;
const LINE_HOLD = 6000;
/** Left alone, he dozes off somewhere between these. */
const NAP_SOONEST = 15_000;
const NAP_LATEST = 20_000;
/** What his box says while he sleeps. */
const SNORE = 'Zzzz... zz...';
/** How long he stays startled when a message wakes him. */
const START = 1400;
const POKES: Mood[] = ['happy', 'okay', 'idea', 'startled'];

/** How wide a character is in his box, in ems: a little generous, so a page never holds more than shows. */
function ems(c: string) {
  if (/[ .,:;!'|ijlI]/.test(c)) return 0.3;
  if (/[frt()-]/.test(c)) return 0.42;
  if (/[mwMW@%]/.test(c)) return 0.9;
  if (/[A-Z]/.test(c)) return 0.7;
  if (c.charCodeAt(0) > 0x2000) return 0.7;
  return 0.58;
}

const widthOf = (word: string) => Array.from({ length: word.length }, (_, i) => ems(word[i]!)).reduce((sum, w) => sum + w, 0) * LINE.size;

/** Where the page that starts `text` ends: as much as fills the lines of a box `width` wide. */
function pageEnd(text: string, width: number) {
  let line = 1;
  let x = 0;
  let end = 0;
  for (const found of text.matchAll(/\n|[^\S\n]+|\S+/g)) {
    const word = found[0];
    if (word === '\n') {
      if (line === LINE.lines) return end;
      line++;
      x = 0;
      continue;
    }
    const wide = widthOf(word);
    if (!word.trim()) {
      x += wide;
      continue;
    }
    if (x > 0 && x + wide > width - (line === LINE.lines ? MARK : 0)) {
      if (line === LINE.lines) return end;
      line++;
      x = 0;
    }
    if (wide <= width - (line === LINE.lines ? MARK : 0)) {
      x += wide;
      end = found.index + word.length;
      continue;
    }
    // A word wider than a line runs over onto the next ones.
    for (let i = 0; i < word.length; i++) {
      const w = ems(word[i]!) * LINE.size;
      if (x + w > width - (line === LINE.lines ? MARK : 0)) {
        if (line === LINE.lines) return found.index + i;
        line++;
        x = 0;
      }
      x += w;
    }
    end = found.index + word.length;
  }
  return text.length;
}

/** Splits a reply into pages that each fill his box, ending at a sentence when one ends near the bottom. */
export function pagesOf(text: string, width: number): string[] {
  const pages: string[] = [];
  let rest = text.trim();
  while (rest) {
    let cut = pageEnd(rest, width) || 1;
    if (cut < rest.length) {
      const head = rest.slice(0, cut + 1);
      const sentence = Math.max(...['. ', '! ', '? ', '\n'].map((end) => head.lastIndexOf(end) + 1));
      if (sentence > cut * 0.75) cut = sentence;
    }
    pages.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  return pages;
}

type Speech = { pages: string[]; at: number };
const SILENT: Speech = { pages: [], at: 0 };

/**
 * How many letters of his line are typed. Kept outside React state: it changes every few ms, and only the box that
 * shows the line reads it (useLetters), so the page around him is not drawn again for every letter.
 */
export type Letters = { get: () => number; set: (n: number) => void; subscribe: (listener: () => void) => () => void };

function letterCount(): Letters {
  let shown = 0;
  const listeners = new Set<() => void>();
  return {
    get: () => shown,
    set: (n) => {
      shown = n;
      listeners.forEach((l) => l());
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

/** The letters typed so far, for the box that shows them. */
export const useLetters = (letters: Letters) => useSyncExternalStore(letters.subscribe, letters.get, letters.get);

/** King Sol's face and his line: what he is doing, what the box says, and how far it has been typed. */
export function useKingSol() {
  const { width: screen } = useWindowDimensions();
  const room = Math.min(screen, maxContentWidth) - MARGINS;
  // Opened at night, he is fast asleep until a message wakes him.
  const [night] = useState(() => isNight());
  const [mood, setMood] = useState<Face>(night ? 'asleep' : 'greeting');
  const [speech, setSpeech] = useState<Speech>(night ? { ...SILENT, pages: [SNORE] } : SILENT);
  const [letters] = useState(letterCount);
  // Whether the page is still being typed: true from a new page until its last letter.
  const [typing, setTyping] = useState(night);
  const asleep = mood === 'asleep';
  const [thinking, setThinking] = useState(false);
  const [look, setLook] = useState<SolOrder['look']>(null);
  const [talk, setTalk] = useState({ id: 0, seconds: 0 });
  // The words of his line to be shown bold.
  const [figures, setFigures] = useState<string[]>([]);
  const rest = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const page = speech.pages[speech.at] ?? '';

  const quiet = useCallback(() => setTalk((t) => (t.seconds ? { id: t.id + 1, seconds: 0 } : t)), []);
  const mouth = useCallback((text: string) => setTalk((t) => ({ id: t.id + 1, seconds: Math.min(3.4, text.length * 0.008) })), []);

  /** Makes a face; after `hold` ms (0: until told otherwise) he goes back to listening. */
  const feel = useCallback((next: Mood, hold = HOLD) => {
    clearTimeout(rest.current);
    setMood(next);
    const doze = () => (rest.current = setTimeout(() => setMood('sleepy'), NAP_SOONEST + Math.random() * (NAP_LATEST - NAP_SOONEST)));
    if (next === 'idle') doze();
    else if (hold) {
      rest.current = setTimeout(() => {
        setMood('idle');
        doze();
      }, hold);
    }
  }, []);

  useEffect(() => () => clearTimeout(rest.current), []);

  useEffect(() => {
    if (!typing) return;
    const step = () => {
      const next = letters.get() + LETTERS;
      letters.set(Math.min(next, page.length));
      if (next >= page.length) setTyping(false);
      else typer = setTimeout(step, LETTER);
    };
    let typer = setTimeout(step, LETTER);
    return () => clearTimeout(typer);
  }, [typing, page, letters]);

  /** Starts typing a page from its first letter. */
  const begin = useCallback(
    (text: string) => {
      letters.set(0);
      setTyping(text.length > 0);
    },
    [letters],
  );

  const speak = useCallback(
    (text: string, face: Mood) => {
      const marked = parts(text);
      const pages = pagesOf(marked.map((p) => p.text).join(''), room);
      setThinking(false);
      setFigures(marked.filter((p) => p.bold).map((p) => p.text));
      setSpeech({ pages, at: 0 });
      begin(pages[0] ?? '');
      mouth(pages[0] ?? '');
      feel(face, LINE_HOLD);
    },
    [feel, mouth, begin, room],
  );

  /** The person has said something: his box empties and he works on it. */
  const think = useCallback(
    (face: Mood) => {
      setSpeech(SILENT);
      begin('');
      setThinking(true);
      setLook(null);
      quiet();
      if (!asleep) return feel(face, 0);
      // Woken by the message: first the start, then to work.
      feel('startled', 0);
      rest.current = setTimeout(() => setMood(face), START);
    },
    [asleep, feel, quiet, begin],
  );

  /** A tap on the box finishes the line being typed, or turns to the next page. */
  const turn = () => {
    if (typing) {
      letters.set(page.length);
      setTyping(false);
      quiet();
    } else if (speech.at < speech.pages.length - 1) {
      setSpeech((s) => ({ ...s, at: s.at + 1 }));
      begin(speech.pages[speech.at + 1]!);
      mouth(speech.pages[speech.at + 1]!);
    }
    // A tap is company too: the wait for his nap starts over.
    if (mood === 'idle' || mood === 'sleepy') feel('idle');
  };

  /** His eyes follow what is being typed; typing wakes him with a start. */
  const watch = (text: string) => {
    // Fast asleep, only a sent message reaches him.
    if (asleep) return;
    if (mood === 'sleepy') feel('startled', 2400);
    // Every letter starts the wait for his nap over.
    else if (!thinking && !typing) feel('idle');
    setLook(text ? { x: -3 + 9 * Math.min(1, (text.length % 30) / 28), y: 5.5 } : null);
  };

  return {
    mood,
    look,
    talk,
    thinking,
    page,
    /** The page, with the words to be shown bold apart. */
    line: emphasized(page, figures),
    /** How much of `line` is typed: read it with useLetters. */
    letters,
    more: !thinking && !typing && speech.at < speech.pages.length - 1,
    speak,
    /** His hello on opening: none from someone asleep. */
    greet: (text: string) => {
      if (!night) speak(text, 'greeting');
    },
    think,
    turn,
    watch,
    lookAway: () => setLook(null),
    poke: () => {
      if (!asleep) feel(POKES[Math.floor(Math.random() * POKES.length)]!, 2200);
    },
  };
}

export type KingSolState = ReturnType<typeof useKingSol>;
