// The app's sounds, from assets/sounds.
export const FILES = {
  send: require('@/../assets/sounds/send.wav'),
  received: require('@/../assets/sounds/received.wav'),
  approved: require('@/../assets/sounds/approved.wav'),
  write_off: require('@/../assets/sounds/write_off.wav'),
  think: require('@/../assets/sounds/think.wav'),
};

export type SoundName = keyof typeof FILES;
