import { StyleSheet, View } from 'react-native';

import { radius } from '@/theme';
import { ThemedText } from './themed-text';

/** A group's emoji on a circle of the group's colour. */
export function GroupIcon({ icon, color, size = 40 }: { icon: string; color: string; size?: number }) {
  return (
    <View style={[styles.circle, { width: size, height: size, backgroundColor: color }]}>
      <ThemedText style={{ fontSize: size / 2, lineHeight: size * 0.7 }}>{icon}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { alignItems: 'center', justifyContent: 'center', borderRadius: radius.full },
});
