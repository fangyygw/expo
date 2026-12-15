import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { expo } from '../app.json';

export default function HomeScreen() {
  const router = useRouter();
  const [count, setCount] = useState(0);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.caption}>
          {String(Platform.OS) === 'harmony'
            ? 'HarmonyOS'
            : Platform.OS === 'ios'
              ? 'iOS'
              : 'Android'}{' '}
          · 首页
        </Text>
        <Text accessibilityRole="header" testID="project-name" style={styles.title}>
          {expo.name}
        </Text>
        <Text style={styles.hint}>试着增加计数，再切换底部标签，看看数字是否保留。</Text>
        <View style={styles.card}>
          <Text testID="click-count" style={styles.count}>
            已点击 {count} 次
          </Text>
          <Pressable
            accessibilityRole="button"
            testID="increment"
            onPress={() => setCount((value) => value + 1)}
            style={({ pressed }) => [styles.step, pressed && styles.pressed]}>
            <Text style={styles.stepText}>点我加一</Text>
          </Pressable>
        </View>
        <Pressable
          accessibilityRole="button"
          testID="open-about"
          onPress={() => router.navigate('/about')}
          style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
          <Text style={styles.buttonText}>打开关于页</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F3F5FC' },
  content: { flexGrow: 1, padding: 28, justifyContent: 'center' },
  caption: { color: '#4046AE', fontSize: 15, fontWeight: '700' },
  title: { marginVertical: 12, color: '#212646', fontSize: 38, fontWeight: '800' },
  hint: { color: '#525D7C', fontSize: 16, lineHeight: 24 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    marginTop: 32,
    marginBottom: 16,
  },
  count: { color: '#212646', fontSize: 22, fontWeight: '600', marginBottom: 16 },
  step: { padding: 14, borderRadius: 12, backgroundColor: '#EAEAFD', alignItems: 'center' },
  stepText: { color: '#4046AE', fontWeight: '600', fontSize: 16 },
  button: { backgroundColor: '#4046AE', padding: 16, borderRadius: 14, alignItems: 'center' },
  buttonText: { color: '#FFFFFF', fontSize: 17, fontWeight: '600' },
  pressed: { opacity: 0.72 },
});
