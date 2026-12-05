import { colors } from '@/theme';
import { KING_SOL_RIG } from './rig';

/** The faces the rig can make. */
export const MOODS = ['idle', 'greeting', 'happy', 'startled', 'panic', 'notes', 'search', 'okay', 'sleepy', 'zone', 'ponder', 'idea', 'sad', 'birthday'] as const;
export type Mood = (typeof MOODS)[number];
/** His moods, and the deep sleep only the app puts him in: the server never asks for it. */
export type Face = Mood | 'asleep';

/** What the drawing is told to do. `look` is where his eyes follow, null to leave them to the animation. */
export type SolOrder = { mood: Face; raised: boolean; talk: { id: number; seconds: number }; look: { x: number; y: number } | null };

/** The box and the window above it, closed and with the keyboard up. */
export const SIZE = { box: 106, boxRaised: 84, window: { width: 140, height: 112 }, windowRaised: { width: 108, height: 89 } };
/** Room above his window for a raised hand or a party hat. */
const HEADROOM = 44;
export const ART_HEIGHT = SIZE.window.height + SIZE.box - 2 + HEADROOM;

const GLIDE = '.26s cubic-bezier(.33,1,.68,1)';
const at = (w: { width: number; height: number }, box: number) => `width:${w.width}px;height:${w.height}px;bottom:${box - 2}px`;

// Back to front: his body, the box with its border (so his feet never show), his hands resting on it.
export const SOL_CSS = `
.ks{position:relative;width:100%;height:${ART_HEIGHT}px;pointer-events:none}
.ks .sol{position:absolute;left:8px;${at(SIZE.window, SIZE.box)};transition:width ${GLIDE},height ${GLIDE},bottom ${GLIDE}}
.ks .sol svg{display:block;width:100%;height:auto;aspect-ratio:258/302;overflow:visible}
.ks .sol svg>circle{display:none}
.ks .sol .hands{position:absolute;left:0;top:0;z-index:3}
.ks .box{position:absolute;left:10px;right:10px;bottom:0;height:${SIZE.box}px;box-sizing:border-box;background:${colors.white};border:2px solid ${colors.espresso};border-radius:18px;z-index:2;transition:height ${GLIDE}}
.ks.raised .sol{${at(SIZE.windowRaised, SIZE.boxRaised)}}
.ks.raised .box{height:${SIZE.boxRaised}px}
`;

/** Deep sleep: the rig's sleepy loop wakes him with a jolt now and then, this one never opens his eyes. */
const ASLEEP = `{ key: 'asleep', name: 'Asleep', pose(t) { const br = 0.5 - 0.5 * Math.cos(2 * Math.PI * t / 3.2);
  const Z = [0, 1, 2].map(i => { const ph = (t / 1.8 + i / 3) % 1; return zz(206 + 22 * ph, 122 - 56 * ph, 11 + 11 * ph, Math.sin(Math.PI * ph)); }).join('');
  return { b: { dy: 3.5 - 0.5 * br, sy: 0.965 + 0.015 * br, sx: 1.015 - 0.01 * br, rot: 4 }, crown: { rot: -1, dy: 1.5 },
    L: { a: -166 + 3 * br, len: 50, bend: 4 }, R: { a: 166 - 3 * br, len: 50, bend: 4 },
    face: { eyeL: 'closed', eyeR: 'closed', lid: 0, ly: 1, mouth: 'snore', open: 0.3 + 0.7 * br }, wfx: Z }; } },
      `;

/** Where the app adds to the lab's rig: his deep sleep, and starting out in it without opening his eyes first. */
export const RIG_ADDITIONS: [string, string][] = [
  ["{ key: 'zone',", `${ASLEEP}{ key: 'zone',`],
  ["queue = [loopSeg('idle')]; next(); step(0);", "queue = [loopSeg(opt.start || 'idle')]; next(); step(0);"],
];
const rig = RIG_ADDITIONS.reduce((script, [at, put]) => script.replace(at, () => put), KING_SOL_RIG);

/** Defines `mountKingSol(element)` on the page, once. */
export const SOL_SCRIPT = `${rig}
window.mountKingSol = function (root) {
  root.innerHTML = '<div class="ks"><div class="sol"></div><div class="box"></div></div>';
  var stage = root.firstChild;
  var sol = null;
  var said = 0;
  return {
    set: function (o) {
      stage.classList.toggle('raised', o.raised);
      // Drawn at the first order, so someone asleep is never seen awake.
      if (!sol) sol = window.KingSol.mount(stage.querySelector('.sol'), { viewBox: '22 26 258 302', ledge: true, start: o.mood === 'asleep' ? 'asleep' : 'idle' });
      sol.play(o.mood);
      sol.look(o.look);
      if (o.talk.id !== said) { said = o.talk.id; sol.talk(o.talk.seconds); }
    },
    destroy: function () { if (sol) sol.destroy(); root.innerHTML = ''; },
  };
};`;
