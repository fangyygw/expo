import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { expo } from '../app.json';

export default function DetailsScreen() {
  const router = useRouter();

  function goHome() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  }

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.caption}>{expo.name}</Text>
        <Text accessibilityRole="header" testID="details-title" style={styles.title}>
          详情页
        </Text>
        <Text style={styles.hint}>
          这个页面来自 app/details.tsx。使用系统返回手势，或点击下方按钮回到首页。
        </Text>
        <Pressable
          accessibilityRole="button"
          testID="back-home"
          onPress={goHome}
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
  caption: { color: '#10685F', fontSize: 15, fontWeight: '700' },
  title: { marginVertical: 12, color: '#142E32', fontSize: 38, fontWeight: '800' },
  hint: { color: '#496266', fontSize: 16, lineHeight: 26 },
  button: {
    marginTop: 32,
    alignItems: 'center',
    padding: 16,
    borderRadius: 14,
    backgroundColor: '#10685F',
  },
  pressed: { opacity: 0.72 },
  buttonText: { color: '#FFFFFF', fontSize: 17, fontWeight: '600' },
});
