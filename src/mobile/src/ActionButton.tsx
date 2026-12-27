import { Pressable, StyleSheet, Text } from 'react-native';

import { Icon, type IconName } from './Icon';
import { colors, radius, space, type } from './theme';

type Props = {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'secondary' | 'danger';
  icon?: IconName;
};

export function ActionButton({ label, onPress, kind = 'primary', icon }: Props) {
  const foreground = kind === 'secondary' ? colors.accent : colors.onAccent;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.button, styles[kind], pressed && styles.pressed]}
    >
      {icon && <Icon name={icon} size={20} color={foreground} />}
      <Text style={[styles.text, { color: foreground }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    gap: space.sm,
    justifyContent: 'center',
    minHeight: 52,
    paddingHorizontal: space.xl,
  },
  primary: { backgroundColor: colors.accent, borderColor: colors.accent },
  secondary: { backgroundColor: colors.card, borderColor: colors.border },
  danger: { backgroundColor: colors.errorText, borderColor: colors.errorText },
  pressed: { opacity: 0.85 },
  text: { ...type.label, fontSize: 16 },
});
