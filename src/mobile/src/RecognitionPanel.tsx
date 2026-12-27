import { ActivityIndicator, Image, StyleSheet, Text, View } from 'react-native';

import { ActionButton } from './ActionButton';
import { Icon } from './Icon';
import { mediaFor, type PilotPlace } from './places';
import { colors, radius, space, type } from './theme';
import type { RecognitionState } from './useRecognition';

type Props = {
  state: RecognitionState;
  onChoosePhoto: () => void;
  onRetry: () => void;
  onConfirm: (place: PilotPlace) => void;
};

export function RecognitionPanel({ state, onChoosePhoto, onRetry, onConfirm }: Props) {
  if (state.status === 'idle') {
    return (
      <View style={styles.panel}>
        <View style={styles.header}>
          <View style={styles.badge}>
            <Icon name="scan-outline" size={24} color={colors.accent} />
          </View>
          <View style={styles.headerText}>
            <Text style={styles.heading}>Scan a landmark</Text>
            <Text style={styles.note}>Pick a photo, we suggest a place, you confirm.</Text>
          </View>
        </View>
        <ActionButton label="Choose a photo" icon="image-outline" onPress={onChoosePhoto} />
        <View style={styles.privacy}>
          <Icon name="lock-closed-outline" size={14} color={colors.subtle} />
          <Text style={[styles.caption, styles.flex]}>
            The photo is sent to the GeoGuide server to find the place and is not stored there.
          </Text>
        </View>
      </View>
    );
  }

  const suggested = state.status === 'recognized' ? mediaFor(state.place.id) : undefined;

  return (
    <View style={styles.panel} accessibilityLiveRegion="polite">
      {'photo' in state && (
        <Image source={{ uri: state.photo.uri }} style={styles.photo} accessibilityLabel="Your photo" />
      )}

      {state.status === 'uploading' && (
        <View style={styles.row}>
          <ActivityIndicator color={colors.accent} />
          <Text style={styles.body}>Looking for this place</Text>
        </View>
      )}
      {state.status === 'recognized' && (
        <View style={styles.match}>
          <Text style={styles.overline}>SUGGESTED MATCH</Text>
          <View style={styles.row}>
            {suggested && <Image source={suggested.photo} style={styles.thumb} />}
            <Text style={[styles.question, styles.flex]}>{`Is this ${state.place.name}?`}</Text>
          </View>
          {suggested && <Text style={styles.caption}>{suggested.attribution}</Text>}
          <View style={styles.row}>
            <Icon name="information-circle-outline" size={16} color={colors.subtle} />
            <Text style={[styles.note, styles.flex]}>Similar places can be confused. Check before you continue.</Text>
          </View>
          <ActionButton label="Yes, open the card" icon="checkmark" onPress={() => onConfirm(state.place)} />
        </View>
      )}
      {state.status === 'unknown' && (
        <View style={[styles.row, styles.notice]}>
          <Icon name="help-circle-outline" size={22} color={colors.highlight} />
          <Text style={[styles.body, styles.flex]}>
            This place could not be identified. Try another photo or choose a place from the list.
          </Text>
        </View>
      )}
      {state.status === 'rejected' && <Text style={styles.errorText}>{state.message}</Text>}
      {state.status === 'picker_error' && (
        <Text style={styles.errorText}>The photo could not be opened. Try again.</Text>
      )}
      {state.status === 'error' && (
        <View style={styles.error}>
          <View style={styles.row}>
            <Icon name="cloud-offline-outline" size={22} color={colors.errorText} />
            <Text style={[styles.errorText, styles.flex]}>
              Could not check this photo. Check the connection to the GeoGuide server and try again.
            </Text>
          </View>
          <ActionButton label="Retry" icon="refresh" kind="danger" onPress={onRetry} />
        </View>
      )}

      <ActionButton
        label={state.status === 'recognized' ? 'No, choose another photo' : 'Choose another photo'}
        icon="images-outline"
        kind="secondary"
        onPress={onChoosePhoto}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    gap: space.md,
    marginTop: space.xl,
    padding: space.lg,
  },
  header: { alignItems: 'center', flexDirection: 'row', gap: space.md },
  headerText: { flex: 1 },
  badge: {
    alignItems: 'center',
    backgroundColor: colors.accentSoft,
    borderRadius: radius.sm,
    height: 48,
    justifyContent: 'center',
    width: 48,
  },
  heading: { ...type.headline, color: colors.text },
  photo: { backgroundColor: colors.border, borderRadius: radius.md, height: 220, width: '100%' },
  thumb: { borderRadius: radius.sm, height: 56, width: 56 },
  row: { alignItems: 'center', flexDirection: 'row', gap: space.md },
  flex: { flex: 1 },
  match: { gap: space.md },
  overline: { ...type.caption, color: colors.subtle, fontWeight: '600', letterSpacing: 1 },
  notice: { backgroundColor: colors.highlightSoft, borderRadius: radius.md, padding: space.md },
  error: { backgroundColor: colors.errorSurface, borderRadius: radius.md, gap: space.md, padding: space.md },
  privacy: { alignItems: 'center', flexDirection: 'row', gap: space.sm },
  question: { ...type.title, color: colors.text },
  body: { ...type.body, color: colors.text },
  note: { ...type.label, color: colors.muted, fontWeight: '400' },
  caption: { ...type.caption, color: colors.subtle },
  errorText: { ...type.body, color: colors.errorText },
});
