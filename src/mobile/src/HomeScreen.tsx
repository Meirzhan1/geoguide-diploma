import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ActionButton } from './ActionButton';
import { PlaceCardView } from './PlaceCardView';
import { PILOT_PLACES, type PilotPlace } from './places';
import { RecognitionPanel } from './RecognitionPanel';
import { colors } from './theme';
import { usePlaceCard } from './usePlaceCard';
import { useRecognition } from './useRecognition';

export function HomeScreen({ apiUrl }: { apiUrl: string }) {
  const { selectedId, state, select, retry, clear } = usePlaceCard(apiUrl);
  // A new photo closes the open card, so an old card never sits next to a new result.
  const recognition = useRecognition(apiUrl, clear);

  const openCard = (place: PilotPlace) => {
    recognition.reset();
    void select(place.id);
  };

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.title} accessibilityRole="header">GeoGuide</Text>
      <Text style={styles.subtitle}>Find a place from a photo or choose it from the list.</Text>

      <RecognitionPanel
        state={recognition.state}
        onChoosePhoto={() => void recognition.choosePhoto()}
        onRetry={recognition.retry}
        onConfirm={openCard}
      />

      <View style={styles.selector}>
        {PILOT_PLACES.map((place) => {
          const selected = place.id === selectedId;
          return (
            <Pressable
              key={place.id}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => openCard(place)}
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
          <ActionButton label="Retry" kind="danger" onPress={retry} />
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
});
