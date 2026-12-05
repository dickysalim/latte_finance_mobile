// Reanimated and Worklets need native code that Jest does not have. Screens only use
// Animated.View and the FadeInDown entering animation, so a plain View stands in.
jest.mock('react-native-reanimated', () => {
  const { View } = require('react-native');
  const chain = { duration: () => chain, easing: () => chain, delay: () => chain };
  class Keyframe {
    duration() {
      return this;
    }
  }
  return {
    __esModule: true,
    default: { View, createAnimatedComponent: (component) => component },
    Keyframe,
    FadeInDown: chain,
    FadeOut: chain,
    LinearTransition: chain,
    useSharedValue: (value) => ({ value }),
    useAnimatedStyle: () => ({}),
    withRepeat: (value) => value,
    withTiming: (value) => value,
    cancelAnimation: () => {},
    Easing: { quad: undefined, inOut: () => undefined, in: () => undefined, bezier: () => undefined },
  };
});

// King Sol is drawn in a web view on phones; Jest has none.
jest.mock('react-native-webview', () => ({ WebView: () => null }));

// Nor a sound player.
jest.mock('expo-audio', () => ({
  createAudioPlayer: () => ({ play: () => {}, seekTo: async () => {}, setPlaybackRate: () => {} }),
  setAudioModeAsync: async () => {},
}));
