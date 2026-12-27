import { ActivityIndicator, Image, StyleSheet, Text, View } from 'react-native';

import { ActionButton } from './ActionButton';
import type { PilotPlace } from './places';
import { colors } from './theme';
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
        <ActionButton label="Choose a photo" onPress={onChoosePhoto} />
        <Text style={styles.note}>
          The photo is sent to the GeoGuide server to find the place and is not stored there.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.panel} accessibilityLiveRegion="polite">
      {'photo' in state && (
        <Image
          source={{ uri: state.photo.uri }}
          style={styles.photo}
          accessibilityLabel="Your photo"
        />
      )}

      {state.status === 'uploading' && (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.accent} />
          <Text style={styles.body}>Looking for this place</Text>
        </View>
      )}
      {state.status === 'recognized' && (
        <>
          <Text style={styles.question}>{`Is this ${state.place.name}?`}</Text>
          <Text style={styles.note}>Similar places can be confused. Check before you continue.</Text>
          <ActionButton label="Yes, open the card" onPress={() => onConfirm(state.place)} />
        </>
      )}
      {state.status === 'unknown' && (
        <Text style={styles.body}>
          This place could not be identified. Try another photo or choose a place from the list.
        </Text>
      )}
      {state.status === 'rejected' && <Text style={styles.errorText}>{state.message}</Text>}
      {state.status === 'picker_error' && (
        <Text style={styles.errorText}>The photo could not be opened. Try again.</Text>
      )}
      {state.status === 'error' && (
        <>
          <Text style={styles.errorText}>
            Could not check this photo. Check the connection to the GeoGuide server and try again.
          </Text>
          <ActionButton label="Retry" kind="danger" onPress={onRetry} />
        </>
      )}

      <ActionButton
        label={state.status === 'recognized' ? 'No, choose another photo' : 'Choose another photo'}
        kind="secondary"
        onPress={onChoosePhoto}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { gap: 12, marginTop: 20 },
  photo: { backgroundColor: colors.border, borderRadius: 16, height: 220, width: '100%' },
  loading: { alignItems: 'center', flexDirection: 'row', gap: 12 },
  question: { color: colors.text, fontSize: 22, fontWeight: '700' },
  body: { color: colors.text, fontSize: 16, lineHeight: 24 },
  note: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  errorText: { color: colors.errorText, fontSize: 16, lineHeight: 24 },
});
