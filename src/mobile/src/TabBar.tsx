import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon, type IconName } from './Icon';
import { colors, radius, space, type } from './theme';

export type Tab = 'explore' | 'guide';

const TABS: { key: Tab; label: string; icon: IconName; active: IconName }[] = [
  { key: 'explore', label: 'Explore', icon: 'compass-outline', active: 'compass' },
  { key: 'guide', label: 'Guide', icon: 'chatbubbles-outline', active: 'chatbubbles' },
];

export function TabBar({ tab, onChange }: { tab: Tab; onChange: (tab: Tab) => void }) {
  return (
    <View style={styles.bar} accessibilityRole="tablist">
      {TABS.map((item) => {
        const selected = item.key === tab;
        return (
          <Pressable
            key={item.key}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={item.label}
            onPress={() => onChange(item.key)}
            style={({ pressed }) => [styles.tab, pressed && styles.pressed]}
          >
            <View style={[styles.indicator, selected && styles.indicatorActive]}>
              <Icon name={selected ? item.active : item.icon} size={22} color={selected ? colors.accentDark : colors.muted} />
            </View>
            <Text style={[styles.label, selected && styles.labelActive]}>{item.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: colors.card,
    borderTopColor: colors.border,
    borderTopWidth: 1,
    flexDirection: 'row',
    paddingBottom: space.xxl,
    paddingTop: space.sm,
  },
  tab: { alignItems: 'center', flex: 1, gap: space.xs, minHeight: 56 },
  pressed: { opacity: 0.85 },
  indicator: { alignItems: 'center', borderRadius: radius.pill, height: 32, justifyContent: 'center', width: 64 },
  indicatorActive: { backgroundColor: colors.accentSoft },
  label: { ...type.caption, color: colors.muted, fontWeight: '600' },
  labelActive: { color: colors.text },
});
