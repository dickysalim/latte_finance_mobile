// Reanimated and Worklets need native code that Jest does not have. Screens only use
// Animated.View and the FadeInDown entering animation, so a plain View stands in. Solms' stage also
// loops an animation; here it holds still.
jest.mock('react-native-reanimated', () => {
  const { View } = require('react-native');
  const chain = { duration: () => chain };
  return {
    __esModule: true,
    default: { View },
    FadeInDown: chain,
    useSharedValue: (value) => ({ value }),
    useAnimatedStyle: () => ({}),
    withRepeat: (value) => value,
    withTiming: (value) => value,
    cancelAnimation: () => {},
    Easing: { quad: undefined, inOut: () => undefined },
  };
});
