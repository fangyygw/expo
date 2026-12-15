import { useState } from 'react';
import { Platform, Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';

import { expo } from './app.json';

export default function App() {
  const [count, setCount] = useState(0);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.intro}>
        <Text style={styles.caption}>
          Expo ·{' '}
          {String(Platform.OS) === 'harmony'
            ? 'HarmonyOS'
            : Platform.OS === 'ios'
              ? 'iOS'
              : 'Android'}
        </Text>
        <Text accessibilityRole="header" style={styles.title} testID="project-name">
          {expo.name}
        </Text>
        <Text style={styles.hint}>修改 App.tsx，试着写下你的第一句问候。</Text>
      </View>
      <View style={styles.counter}>
        <Text style={styles.value} testID="click-count">
          已点击 {count} 次
        </Text>
        <Pressable
          accessibilityRole="button"
          testID="increment"
          onPress={() => setCount((value) => value + 1)}
          style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
          <Text style={styles.buttonText}>点我加一</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F3F5FC' },
  content: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 28, paddingVertical: 64 },
  intro: { marginBottom: 36 },
  caption: { color: '#4046AE', fontSize: 15, fontWeight: '700' },
  title: { marginVertical: 12, color: '#212646', fontSize: 38, fontWeight: '800' },
  hint: { color: '#525D7C', fontSize: 16, lineHeight: 24 },
  counter: { padding: 24, borderRadius: 24, backgroundColor: '#FFFFFF' },
  value: { color: '#212646', fontSize: 22, fontWeight: '600', marginBottom: 20 },
  button: { padding: 16, alignItems: 'center', borderRadius: 14, backgroundColor: '#4046AE' },
  pressed: { opacity: 0.72 },
  buttonText: { color: '#FFFFFF', fontSize: 17, fontWeight: '600' },
});
