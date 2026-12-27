import { StatusBar as ExpoStatusBar } from 'expo-status-bar';
import { StatusBar, StyleSheet, Text, View } from 'react-native';

import { API_URL } from './src/config';
import { HomeScreen } from './src/HomeScreen';
import { colors } from './src/theme';

export default function App() {
  return (
    <View style={styles.screen}>
      <ExpoStatusBar style="dark" />
      {API_URL ? (
        <HomeScreen apiUrl={API_URL} />
      ) : (
        <Text style={styles.setup}>
          GeoGuide has no server address. Copy .env.example to .env, set EXPO_PUBLIC_API_URL and
          restart Metro.
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // Android draws the app behind the status bar, so its height is added as padding.
  screen: { backgroundColor: colors.surface, flex: 1, paddingTop: StatusBar.currentHeight ?? 0 },
  setup: { color: colors.text, fontSize: 16, lineHeight: 24, padding: 24 },
});
