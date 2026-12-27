import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { PlaceCardView } from './PlaceCardView';
import { PILOT_PLACES } from './places';
import { colors } from './theme';
import { usePlaceCard } from './usePlaceCard';

export function HomeScreen({ apiUrl }: { apiUrl: string }) {
  const { selectedId, state, select, retry } = usePlaceCard(apiUrl);

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.title} accessibilityRole="header">GeoGuide</Text>
      <Text style={styles.subtitle}>Choose a place to open its card.</Text>

      <View style={styles.selector}>
        {PILOT_PLACES.map((place) => {
          const selected = place.id === selectedId;
          return (
            <Pressable
              key={place.id}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => void select(place.id)}
              style={[styles.option, selected && styles.optionSelected]}
            >
              <Text style={[styles.optionText, selected && styles.optionTextSelected]}>
                {place.name}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {state.status === 'loading' && (
        <View style={styles.loading} accessibilityLiveRegion="polite">
          <ActivityIndicator color={colors.accent} size="large" />
          <Text style={styles.loadingText}>Loading the place card</Text>
        </View>
      )}
      {state.status === 'not_found' && (
        <View style={styles.error} accessibilityLiveRegion="polite">
          <Text style={styles.errorText}>Place not found</Text>
        </View>
      )}
      {state.status === 'error' && (
        <View style={styles.error} accessibilityLiveRegion="polite">
          <Text style={styles.errorText}>
            Could not load this place. Check the connection to the GeoGuide server and try again.
          </Text>
          <Pressable accessibilityRole="button" onPress={retry} style={styles.retry}>
            <Text style={styles.retryText}>Retry</Text>
          </Pressable>
        </View>
      )}
      {state.status === 'ready' && <PlaceCardView card={state.card} />}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, paddingBottom: 64 },
  title: { color: colors.text, fontSize: 32, fontWeight: '700' },
  subtitle: { color: colors.muted, fontSize: 16, marginTop: 4 },
  selector: { gap: 10, marginVertical: 20 },
  option: {
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 52,
    paddingHorizontal: 16,
  },
  optionSelected: { backgroundColor: colors.accent, borderColor: colors.accent },
  optionText: { color: colors.text, fontSize: 16, fontWeight: '600' },
  optionTextSelected: { color: colors.onAccent },
  loading: { alignItems: 'center', gap: 12, padding: 24 },
  loadingText: { color: colors.muted, fontSize: 16 },
  error: { backgroundColor: colors.errorSurface, borderRadius: 16, gap: 16, padding: 20 },
  errorText: { color: colors.errorText, fontSize: 16, lineHeight: 24 },
  retry: {
    alignItems: 'center',
    backgroundColor: colors.errorText,
    borderRadius: 12,
    justifyContent: 'center',
    minHeight: 48,
  },
  retryText: { color: colors.onAccent, fontSize: 16, fontWeight: '600' },
});
