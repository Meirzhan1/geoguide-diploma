import { Pressable, StyleSheet, Text } from 'react-native';

import { colors } from './theme';

type Props = { label: string; onPress: () => void; kind?: 'primary' | 'secondary' | 'danger' };

export function ActionButton({ label, onPress, kind = 'primary' }: Props) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={[styles.button, styles[kind]]}>
      <Text style={[styles.text, kind === 'secondary' && styles.secondaryText]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 48,
    paddingHorizontal: 16,
  },
  primary: { backgroundColor: colors.accent, borderColor: colors.accent },
  secondary: { backgroundColor: colors.card, borderColor: colors.accent },
  danger: { backgroundColor: colors.errorText, borderColor: colors.errorText },
  text: { color: colors.onAccent, fontSize: 16, fontWeight: '600' },
  secondaryText: { color: colors.accent },
});
