import { useEffect, useRef, useState } from 'react';

import { reducedMotion } from './motion';

const easeOut = (t: number) => 1 - (1 - t) ** 3;

/** The numbers of `target`, travelling there from where they were over `ms`. A list of another length lands at once. */
export function useTween(target: number[], ms: number, delay = 0): number[] {
  const [now, setNow] = useState(target);
  const shown = useRef(target);
  const key = target.join(',');
  const goal = useRef(target);
  useEffect(() => {
    goal.current = target;
  });
  useEffect(() => {
    const from = shown.current;
    const to = goal.current;
    if (from.length !== to.length || reducedMotion()) {
      shown.current = to;
      setNow(to);
      return;
    }
    if (from.every((v, i) => v === to[i])) return;
    const started = Date.now() + delay;
    let frame = requestAnimationFrame(function step() {
      // Nothing moves, and nothing is drawn again, until the delay is over.
      if (Date.now() < started) {
        frame = requestAnimationFrame(step);
        return;
      }
      const t = Math.min(1, (Date.now() - started) / ms);
      shown.current = to.map((v, i) => from[i]! + (v - from[i]!) * easeOut(t));
      setNow(shown.current);
      if (t < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [key, ms, delay]);
  return now.length === target.length ? now : target;
}
