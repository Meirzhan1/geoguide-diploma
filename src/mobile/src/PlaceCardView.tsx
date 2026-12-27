import { Image, Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import type { PlaceCard } from './api';
import { Icon, type IconName } from './Icon';
import { mediaFor } from './places';
import { colors, radius, space, touchTarget, type } from './theme';

function sourceLabel(url: string) {
  return url.replace(/^https?:\/\//, '').split('/')[0];
}

function InfoRow({ icon, label, value }: { icon: IconName; label: string; value: string }) {
  return (
    <View style={styles.info}>
      <View style={styles.infoIcon}>
        <Icon name={icon} size={18} color={colors.accent} />
      </View>
      <View style={styles.flex}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.body}>{value}</Text>
      </View>
    </View>
  );
}

export function PlaceCardView({ card }: { card: PlaceCard }) {
  const { latitude, longitude } = card.coordinates;
  const media = mediaFor(card.id);
  return (
    <View style={styles.card} testID="place-card">
      {media && (
        <View>
          <Image source={media.photo} style={styles.hero} accessibilityLabel={`Photo of ${card.name}`} />
          <Text style={styles.attribution}>{media.attribution}</Text>
        </View>
      )}
      <View style={styles.content}>
        <View style={styles.chips}>
          <View style={styles.chip}>
            <Text style={styles.chipText}>{card.category.replace(/_/g, ' ')}</Text>
          </View>
          <View style={[styles.chip, styles.verified]}>
            <Icon name="shield-checkmark" size={14} color={colors.success} />
            <Text style={[styles.chipText, styles.verifiedText]}>Verified sources</Text>
          </View>
        </View>
        <Text style={styles.name} accessibilityRole="header">{card.name}</Text>
        <Text style={styles.description}>{card.description}</Text>

        <View style={styles.infoGroup}>
          <InfoRow icon="time-outline" label="Opening hours" value={card.opening_hours ?? 'Hours unavailable'} />
          <InfoRow icon="location-outline" label="Coordinates" value={`${latitude.toFixed(5)}, ${longitude.toFixed(5)}`} />
        </View>

        <Text style={styles.section}>Facts</Text>
        {card.facts.length === 0 && <Text style={styles.body}>No verified facts yet</Text>}
        {card.facts.map((fact) => (
          <View key={`${fact.source_url}|${fact.text}`} style={styles.fact}>
            <Icon name="checkmark-circle" size={20} color={colors.success} />
            <View style={styles.flex}>
              <Text style={styles.body}>{fact.text}</Text>
              <Pressable
                accessibilityRole="link"
                onPress={() => Linking.openURL(fact.source_url).catch(() => undefined)}
                style={({ pressed }) => [styles.source, pressed && styles.pressed]}
              >
                <Text style={styles.sourceText}>{`Source: ${sourceLabel(fact.source_url)}`}</Text>
                <Icon name="open-outline" size={14} color={colors.accent} />
              </Pressable>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  hero: { height: 220, width: '100%' },
  attribution: {
    ...type.caption,
    backgroundColor: colors.scrim,
    bottom: 0,
    color: colors.onAccent,
    left: 0,
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
    position: 'absolute',
    right: 0,
  },
  content: { padding: space.xl },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  chip: {
    alignItems: 'center',
    backgroundColor: colors.accentSoft,
    borderRadius: radius.pill,
    flexDirection: 'row',
    gap: space.xs,
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
  },
  chipText: { ...type.caption, color: colors.accentDark, fontWeight: '600', textTransform: 'capitalize' },
  verified: { backgroundColor: colors.successSoft },
  verifiedText: { color: colors.success, textTransform: 'none' },
  name: { ...type.display, color: colors.text, marginTop: space.md },
  description: { ...type.body, color: colors.muted, marginTop: space.sm },
  infoGroup: { gap: space.md, marginTop: space.xl },
  info: { alignItems: 'center', flexDirection: 'row', gap: space.md },
  infoIcon: {
    alignItems: 'center',
    backgroundColor: colors.accentSoft,
    borderRadius: radius.sm,
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  flex: { flex: 1 },
  label: { ...type.caption, color: colors.subtle },
  section: { ...type.title, color: colors.text, marginBottom: space.sm, marginTop: space.xxl },
  body: { ...type.body, color: colors.text },
  fact: {
    borderColor: colors.border,
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    gap: space.md,
    marginTop: space.md,
    padding: space.lg,
  },
  pressed: { opacity: 0.85 },
  source: { alignItems: 'center', flexDirection: 'row', gap: space.xs, minHeight: touchTarget },
  sourceText: { ...type.label, color: colors.accent },
});
