import { StatusBar as ExpoStatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { StatusBar, StyleSheet, Text, View } from 'react-native';

import { API_URL } from './src/config';
import { GuideScreen } from './src/GuideScreen';
import { HomeScreen } from './src/HomeScreen';
import { TabBar, type Tab } from './src/TabBar';
import { colors } from './src/theme';

export default function App() {
  const [tab, setTab] = useState<Tab>('explore');
  return (
    <View style={styles.screen}>
      <ExpoStatusBar style="dark" />
      {API_URL ? (
        <>
          <View style={[styles.page, tab !== 'explore' && styles.hidden]}>
            <HomeScreen apiUrl={API_URL} />
          </View>
          <View style={[styles.page, tab !== 'guide' && styles.hidden]}>
            <GuideScreen apiUrl={API_URL} />
          </View>
          <TabBar tab={tab} onChange={setTab} />
        </>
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
  page: { flex: 1 },
  hidden: { display: 'none' },
  setup: { color: colors.text, fontSize: 16, lineHeight: 24, padding: 24 },
});
