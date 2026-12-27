import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import type { PlaceCard } from './api';
import { colors } from './theme';

function sourceLabel(url: string) {
  return url.replace(/^https?:\/\//, '').split('/')[0];
}

export function PlaceCardView({ card }: { card: PlaceCard }) {
  const { latitude, longitude } = card.coordinates;
  return (
    <View style={styles.card} testID="place-card">
      <Text style={styles.category}>{card.category.replace(/_/g, ' ')}</Text>
      <Text style={styles.name} accessibilityRole="header">{card.name}</Text>
      <Text style={styles.body}>{card.description}</Text>

      <Text style={styles.label}>Opening hours</Text>
      <Text style={styles.body}>{card.opening_hours ?? 'Hours unavailable'}</Text>

      <Text style={styles.label}>Coordinates</Text>
      <Text style={styles.body}>{`${latitude.toFixed(5)}, ${longitude.toFixed(5)}`}</Text>

      <Text style={styles.label}>Facts</Text>
      {card.facts.length === 0 && <Text style={styles.body}>No verified facts yet</Text>}
      {card.facts.map((fact) => (
        <View key={`${fact.source_url}|${fact.text}`} style={styles.fact}>
          <Text style={styles.body}>{fact.text}</Text>
          <Pressable
            accessibilityRole="link"
            onPress={() => Linking.openURL(fact.source_url).catch(() => undefined)}
            style={styles.source}
          >
            <Text style={styles.sourceText}>{`Source: ${sourceLabel(fact.source_url)}`}</Text>
          </Pressable>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderRadius: 16,
    borderWidth: 1,
    padding: 20,
  },
  category: { color: colors.accent, fontSize: 14, fontWeight: '600', textTransform: 'capitalize' },
  name: { color: colors.text, fontSize: 26, fontWeight: '700', marginBottom: 8, marginTop: 4 },
  label: { color: colors.muted, fontSize: 14, fontWeight: '600', marginTop: 18 },
  body: { color: colors.text, fontSize: 16, lineHeight: 24, marginTop: 4 },
  fact: { marginTop: 4 },
  source: { justifyContent: 'center', minHeight: 48 },
  sourceText: { color: colors.accent, fontSize: 14, textDecorationLine: 'underline' },
});
