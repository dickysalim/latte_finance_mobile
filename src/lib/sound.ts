import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';

import { FILES, type SoundName } from './sound-files';

const players = new Map<SoundName, AudioPlayer>();
let muted = false;
let ready = false;

function play(name: SoundName, volume: number) {
  if (muted) return;
  try {
    if (!ready) {
      ready = true;
      // The phone's silent switch is respected, and music playing carries on.
      void setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' }).catch(() => {});
    }
    let player = players.get(name);
    if (!player) {
      player = createAudioPlayer(FILES[name]);
      players.set(name, player);
    }
    player.volume = volume;
    void player.seekTo(0);
    player.play();
  } catch {
    // A sound that cannot play is not worth a failed screen.
  }
}

const VOLUME = { send: 0.6, received: 0.6, approved: 0.7, write_off: 0.7 };
export const playSound = (name: keyof typeof VOLUME) => play(name, VOLUME[name]);

/** Key clicks belong to the web app's keyboard; phones click their own. */
export function playTick() {}

export function setMuted(value: boolean) {
  muted = value;
}
