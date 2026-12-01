import { View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** iOS reads the colour only from a box taller than 10px. */
const MIN_HEIGHT = 12;

/**
 * iOS home screen web app only: since iOS 26 it lays a pale blur over the top of the page unless a solid,
 * full-width box is fixed there; the status bar then takes that colour. Nothing is drawn anywhere else.
 */
export function StatusBarFill({ color }: { color: string }) {
  const insets = useSafeAreaInsets();
  if (!(globalThis.navigator as { standalone?: boolean } | undefined)?.standalone) return null;
  return (
    <View
      pointerEvents="none"
      style={[{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 10 } as unknown as ViewStyle, { height: Math.max(insets.top, MIN_HEIGHT), backgroundColor: color }]}
    />
  );
}
