import { Asset } from 'expo-asset';

import { FILES, type SoundName } from './sound-files';

/** Web Audio: quick to start, on iPhone too. Browsers stay silent until the page has been touched. */
let context: AudioContext | null = null;
const loaded = new Map<SoundName, Promise<AudioBuffer>>();
let muted = false;

const engine = () => {
  if (context || typeof window === 'undefined' || !window.AudioContext) return context;
  context = new window.AudioContext();
  window.addEventListener('pointerdown', () => void context?.resume(), { capture: true });
  return context;
};
// Before the first tap, so that tap unlocks the sound.
engine();

function load(audio: AudioContext, name: SoundName) {
  let found = loaded.get(name);
  if (!found) {
    found = fetch(Asset.fromModule(FILES[name]).uri)
      .then((r) => r.arrayBuffer())
      .then((bytes) => audio.decodeAudioData(bytes));
    loaded.set(name, found);
    found.catch(() => loaded.delete(name));
  }
  return found;
}

/** The thinking beat now asked for or sounding; stopping moves it on, so a late load plays nothing. */
let turn = 0;
let thinking: AudioBufferSourceNode | null = null;

function play(name: SoundName, volume: number) {
  const mine = turn;
  const audio = engine();
  if (muted || !audio) return;
  void load(audio, name)
    .then((buffer) => {
      if (audio.state !== 'running' || (name === 'think' && mine !== turn)) return;
      const source = audio.createBufferSource();
      const gain = audio.createGain();
      source.buffer = buffer;
      gain.gain.value = volume;
      source.connect(gain).connect(audio.destination);
      source.start();
      if (name === 'think') thinking = source;
    })
    .catch(() => {});
}

/** The click's sound and its path to the speaker, built once. */
let tick: { buffer: AudioBuffer; input: AudioNode } | null = null;

/** The key click: a few milliseconds of fading noise, made here so it starts at once. */
export function playTick() {
  const audio = engine();
  if (muted || audio?.state !== 'running') return;
  if (!tick) {
    const buffer = audio.createBuffer(1, Math.round(audio.sampleRate * 0.012), audio.sampleRate);
    const wave = buffer.getChannelData(0);
    for (let i = 0; i < wave.length; i += 1) wave[i] = (Math.random() * 2 - 1) * (1 - i / wave.length) ** 4;
    const filter = audio.createBiquadFilter();
    const gain = audio.createGain();
    filter.type = 'bandpass';
    filter.frequency.value = 2200;
    gain.gain.value = 0.02;
    filter.connect(gain).connect(audio.destination);
    tick = { buffer, input: filter };
  }
  const source = audio.createBufferSource();
  source.buffer = tick.buffer;
  source.connect(tick.input);
  source.start();
}

const VOLUME = { send: 0.6, received: 0.6, approved: 0.7, write_off: 0.7 };
export const playSound = (name: keyof typeof VOLUME) => play(name, VOLUME[name]);

/** One beat of King Sol's thinking taps, `share` of its usual loudness. */
export const playThinking = (share: number) => play('think', 0.5 * share);

/** Cuts the taps off, for when the reply is here. */
export function stopThinking() {
  turn += 1;
  thinking?.stop();
  thinking = null;
}

export function setMuted(value: boolean) {
  muted = value;
}
