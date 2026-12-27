import { type ComponentRef, useEffect, useRef } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ActionButton } from './ActionButton';
import { Icon } from './Icon';
import { PlaceCardView } from './PlaceCardView';
import { mediaFor, PILOT_PLACES, type PilotPlace } from './places';
import { RecognitionPanel } from './RecognitionPanel';
import { colors, radius, space, type } from './theme';
import { usePlaceCard } from './usePlaceCard';
import { useRecognition } from './useRecognition';

export function HomeScreen({ apiUrl }: { apiUrl: string }) {
  const { selectedId, state, select, retry, clear } = usePlaceCard(apiUrl);
  // A new photo closes the open card, so an old card never sits next to a new result.
  const recognition = useRecognition(apiUrl, clear);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const cardOffset = useRef(0);

  const openCard = (place: PilotPlace) => {
    recognition.reset();
    void select(place.id);
  };

  useEffect(() => {
    if (state.status === 'ready') scroll.current?.scrollTo({ y: cardOffset.current, animated: true });
  }, [state]);

  return (
    <ScrollView ref={scroll} contentContainerStyle={styles.content}>
      <View style={styles.brand}>
        <View style={styles.logo}>
          <Icon name="compass" size={22} color={colors.onAccent} />
        </View>
        <Text style={styles.brandName}>GeoGuide</Text>
      </View>
      <Text style={styles.title} accessibilityRole="header">Discover the Almaty Region</Text>
      <Text style={styles.subtitle}>Find a place from a photo or choose it from the list.</Text>

      <RecognitionPanel
        state={recognition.state}
        onChoosePhoto={() => void recognition.choosePhoto()}
        onRetry={recognition.retry}
        onConfirm={openCard}
      />

      <Text style={styles.section}>Pilot places</Text>
      <View style={styles.selector}>
        {PILOT_PLACES.map((place) => {
          const selected = place.id === selectedId;
          const media = mediaFor(place.id);
          return (
            <Pressable
              key={place.id}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => openCard(place)}
              style={({ pressed }) => [styles.option, selected && styles.optionSelected, pressed && styles.pressed]}
            >
              {media && <Image source={media.photo} style={styles.thumb} />}
              <View style={styles.optionText}>
                <Text style={styles.optionName}>{place.name}</Text>
                {media && <Text style={styles.optionTagline} numberOfLines={2}>{media.tagline}</Text>}
                {media && <Text style={styles.attribution}>{media.attribution}</Text>}
              </View>
              <Icon
                name={selected ? 'checkmark-circle' : 'chevron-forward'}
                size={22}
                color={selected ? colors.accent : colors.subtle}
              />
            </Pressable>
          );
        })}
      </View>

      <View onLayout={(event) => { cardOffset.current = event.nativeEvent.layout.y; }}>
        {state.status === 'loading' && (
          <View style={styles.loading} accessibilityLiveRegion="polite">
            <ActivityIndicator color={colors.accent} size="large" />
            <Text style={styles.loadingText}>Loading the place card</Text>
          </View>
        )}
        {state.status === 'not_found' && (
          <View style={styles.error} accessibilityLiveRegion="polite">
            <Icon name="alert-circle-outline" size={24} color={colors.errorText} />
            <Text style={styles.errorText}>Place not found</Text>
          </View>
        )}
        {state.status === 'error' && (
          <View style={styles.error} accessibilityLiveRegion="polite">
            <Icon name="cloud-offline-outline" size={28} color={colors.errorText} />
            <Text style={styles.errorText}>
              Could not load this place. Check the connection to the GeoGuide server and try again.
            </Text>
            <ActionButton label="Retry" icon="refresh" kind="danger" onPress={retry} />
          </View>
        )}
        {state.status === 'ready' && <PlaceCardView card={state.card} />}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: space.xl, paddingBottom: space.xxxl },
  brand: { alignItems: 'center', flexDirection: 'row', gap: space.sm },
  logo: {
    alignItems: 'center',
    backgroundColor: colors.accent,
    borderRadius: radius.sm,
    height: 36,
    justifyContent: 'center',
    width: 36,
  },
  brandName: { ...type.headline, color: colors.text },
  title: { ...type.display, color: colors.text, marginTop: space.xl },
  subtitle: { ...type.body, color: colors.muted, marginTop: space.xs },
  section: { ...type.title, color: colors.text, marginTop: space.xxl },
  selector: { gap: space.md, marginBottom: space.xl, marginTop: space.md },
  option: {
    alignItems: 'center',
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    gap: space.md,
    minHeight: 52,
    padding: space.md,
  },
  optionSelected: { backgroundColor: colors.accentSoft, borderColor: colors.accent },
  pressed: { opacity: 0.85 },
  thumb: { borderRadius: radius.sm, height: 72, width: 72 },
  optionText: { flex: 1, gap: 2 },
  optionName: { ...type.headline, color: colors.text },
  optionTagline: { ...type.label, color: colors.muted, fontWeight: '400' },
  attribution: { ...type.caption, color: colors.subtle },
  loading: { alignItems: 'center', gap: space.md, padding: space.xxl },
  loadingText: { ...type.body, color: colors.muted },
  error: {
    alignItems: 'stretch',
    backgroundColor: colors.errorSurface,
    borderRadius: radius.md,
    gap: space.md,
    padding: space.xl,
  },
  errorText: { ...type.body, color: colors.errorText },
});
