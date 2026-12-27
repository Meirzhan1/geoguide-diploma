import { StyleSheet, Text, View } from 'react-native';

import { colors } from './theme';

export function HomeScreen({ apiUrl }: { apiUrl: string }) {
  return (
    <View style={styles.content}>
      <Text style={styles.title} accessibilityRole="header">GeoGuide</Text>
      <Text style={styles.subtitle}>Your guide to places in Kazakhstan</Text>
      <Text style={styles.server}>{`Server: ${apiUrl}`}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20 },
  title: { color: colors.text, fontSize: 32, fontWeight: '700' },
  subtitle: { color: colors.muted, fontSize: 16, marginTop: 4 },
  server: { color: colors.muted, fontSize: 14, marginTop: 20 },
});
