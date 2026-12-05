import { StyleSheet, View } from 'react-native';

import { AppScreen } from '@/components/app-screen';
import { EmptyCard } from '@/components/home/pieces';
import { ThemedText } from '@/components/themed-text';
import { palette } from '@/theme';

/** Reports are still to be designed. */
export default function ReportScreen() {
  return (
    <AppScreen>
      <View style={styles.page}>
        <ThemedText style={styles.heading} accessibilityRole="header">
          Report
        </ThemedText>
        <EmptyCard title="Coming soon" hint="Reports are not ready yet." />
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  page: { gap: 14 },
  heading: { fontFamily: 'Outfit_600SemiBold', fontSize: 20, lineHeight: 26, color: palette.textHeading },
});
