import { useCallback, useEffect, useRef, useState } from 'react';

import type { Face, Mood, SolOrder } from '@/components/king-sol/art';
import { emphasized, parts } from './emphasis';
import { isNight } from './night';

/** One letter of his line every so many ms. */
const LETTER = 22;
/** A long reply is split into pages of at most this many characters. */
const PAGE = 112;
/** How long a face is held before he goes back to listening. */
const HOLD = 4200;
const LINE_HOLD = 6000;
/** Left alone this long, he dozes off. */
const NAP = 45_000;
/** What his box says while he sleeps, how slowly, and how long before it starts over. */
const SNORE = 'Zzzz... zz...';
const SNORE_LETTER = 220;
const SNORE_AGAIN = 2600;
/** How long he stays startled when a message wakes him. */
const START = 1400;
const POKES: Mood[] = ['happy', 'okay', 'idea', 'startled'];

/** Splits at sentence ends, or at a space when one sentence is too long. */
export function pagesOf(text: string, most = PAGE): string[] {
  const pages: string[] = [];
  let rest = text.trim();
  while (rest.length > most) {
    const head = rest.slice(0, most + 1);
    const sentence = Math.max(...['. ', '! ', '? ', '\n'].map((end) => head.lastIndexOf(end) + 1));
    const space = head.lastIndexOf(' ');
    const cut = sentence > most / 3 ? sentence : space > 0 ? space : most;
    pages.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  return rest ? [...pages, rest] : pages;
}

type Speech = { pages: string[]; at: number; shown: number };
const SILENT: Speech = { pages: [], at: 0, shown: 0 };

/** King Sol's face and his line: what he is doing, what the box says, and how far it has been typed. */
export function useKingSol() {
  // Opened at night, he is fast asleep until a message wakes him.
  const [night] = useState(() => isNight());
  const [mood, setMood] = useState<Face>(night ? 'asleep' : 'greeting');
  const [speech, setSpeech] = useState<Speech>(night ? { ...SILENT, pages: [SNORE] } : SILENT);
  const asleep = mood === 'asleep';
  const [thinking, setThinking] = useState(false);
  const [look, setLook] = useState<SolOrder['look']>(null);
  const [talk, setTalk] = useState({ id: 0, seconds: 0 });
  // The words of his line to be shown bold.
  const [figures, setFigures] = useState<string[]>([]);
  const rest = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const page = speech.pages[speech.at] ?? '';
  const typing = speech.shown < page.length;

  const quiet = useCallback(() => setTalk((t) => (t.seconds ? { id: t.id + 1, seconds: 0 } : t)), []);
  const mouth = useCallback((text: string) => setTalk((t) => ({ id: t.id + 1, seconds: Math.min(3.4, text.length * 0.026) })), []);

  /** Makes a face; after `hold` ms (0: until told otherwise) he goes back to listening. */
  const feel = useCallback((next: Mood, hold = HOLD) => {
    clearTimeout(rest.current);
    setMood(next);
    const doze = () => (rest.current = setTimeout(() => setMood('sleepy'), NAP));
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
    if (!typing && !asleep) return;
    const typer = setTimeout(() => setSpeech((s) => ({ ...s, shown: typing ? s.shown + 1 : 0 })), typing ? (asleep ? SNORE_LETTER : LETTER) : SNORE_AGAIN);
    return () => clearTimeout(typer);
  }, [typing, asleep, speech.shown]);

  const speak = useCallback(
    (text: string, face: Mood) => {
      const marked = parts(text);
      const pages = pagesOf(marked.map((p) => p.text).join(''));
      setThinking(false);
      setFigures(marked.filter((p) => p.bold).map((p) => p.text));
      setSpeech({ pages, at: 0, shown: 0 });
      mouth(pages[0] ?? '');
      feel(face, LINE_HOLD);
    },
    [feel, mouth],
  );

  /** The person has said something: his box empties and he works on it. */
  const think = useCallback(
    (face: Mood) => {
      setSpeech(SILENT);
      setThinking(true);
      setLook(null);
      quiet();
      if (!asleep) return feel(face, 0);
      // Woken by the message: first the start, then to work.
      feel('startled', 0);
      rest.current = setTimeout(() => setMood(face), START);
    },
    [asleep, feel, quiet],
  );

  /** A tap on the box finishes the line being typed, or turns to the next page. */
  const turn = () => {
    if (typing) {
      setSpeech((s) => ({ ...s, shown: page.length }));
      quiet();
    } else if (speech.at < speech.pages.length - 1) {
      setSpeech((s) => ({ ...s, at: s.at + 1, shown: 0 }));
      mouth(speech.pages[speech.at + 1]!);
    }
  };

  /** His eyes follow what is being typed; typing wakes him with a start. */
  const watch = (text: string) => {
    // Fast asleep, only a sent message reaches him.
    if (asleep) return;
    if (mood === 'sleepy') feel('startled', 2400);
    else if (mood !== 'idle' && !thinking && !typing) feel('idle');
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
    shown: speech.shown,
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
