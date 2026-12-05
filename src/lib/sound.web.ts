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

function play(name: SoundName, volume: number) {
  const audio = engine();
  if (muted || !audio) return;
  void load(audio, name)
    .then((buffer) => {
      if (audio.state !== 'running') return;
      const source = audio.createBufferSource();
      const gain = audio.createGain();
      source.buffer = buffer;
      gain.gain.value = volume;
      source.connect(gain).connect(audio.destination);
      source.start();
    })
    .catch(() => {});
}

const VOLUME = { send: 0.6, received: 0.6, approved: 0.7, write_off: 0.7 };
export const playSound = (name: keyof typeof VOLUME) => play(name, VOLUME[name]);

export function setMuted(value: boolean) {
  muted = value;
}
