import { useRouter } from 'expo-router';
import { Platform, Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { expo } from '../app.json';

export default function AboutScreen() {
  const router = useRouter();

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.caption}>
          {String(Platform.OS) === 'harmony'
            ? 'HarmonyOS'
            : Platform.OS === 'ios'
              ? 'iOS'
              : 'Android'}{' '}
          · 关于
        </Text>
        <Text accessibilityRole="header" testID="about-title" style={styles.title}>
          {expo.name}
        </Text>
        <Text style={styles.hint}>
          这个标签页来自 app/about.tsx。要调整底部标签的名称和顺序，请编辑 app/_layout.tsx。
        </Text>
        <Pressable
          accessibilityRole="button"
          testID="back-home"
          onPress={() => router.navigate('/')}
          style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
          <Text style={styles.buttonText}>返回首页</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#FFFFFF' },
  content: { flexGrow: 1, justifyContent: 'center', padding: 28 },
  caption: { color: '#4046AE', fontSize: 15, fontWeight: '700' },
  title: { marginVertical: 12, color: '#212646', fontSize: 38, fontWeight: '800' },
  hint: { color: '#525D7C', fontSize: 16, lineHeight: 26 },
  button: {
    marginTop: 32,
    alignItems: 'center',
    padding: 16,
    borderRadius: 14,
    backgroundColor: '#4046AE',
  },
  pressed: { opacity: 0.72 },
  buttonText: { color: '#FFFFFF', fontSize: 17, fontWeight: '600' },
});
