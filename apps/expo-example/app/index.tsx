import { MountedCheckHost } from '../src/validation/mountedChecks';
import { ImageCheckHost } from '../src/validation/imageViewChecks';
import { VerificationVideo } from '../src/validation/videoChecks';
import AntDesign from '@expo/vector-icons/AntDesign';
import { useState, useEffect } from 'react';
import { router } from 'expo-router';
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MODULE_CATEGORIES, MODULES } from '../src/registry';
import { palette } from '../src/ui';

let started = false;
export default function HomeScreen() {
  useEffect(() => {
    if (
      process.env.EXPO_PUBLIC_HARMONY_VERIFY === '1' &&
      process.env.EXPO_PUBLIC_HARMONY_ASSERTIONS_ONLY === '1' &&
      !started
    ) {
      started = true;
      void require('../src/verification').runChecks();
    }
  }, []);
  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState('');
  const filtered = MODULES.filter((m) =>
    [m.id, m.title, m.packageName, m.category]
      .join(' ')
      .toLowerCase()
      .includes(search.trim().toLowerCase())
  );
  return (
    <ScrollView
      contentContainerStyle={[
        styles.page,
        { paddingTop: insets.top + 22, paddingBottom: insets.bottom + 40 },
      ]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      testID="home-module-list">
      {process.env.EXPO_PUBLIC_HARMONY_ASSERTIONS_ONLY === '1' && (
        <>
          <ImageCheckHost />
          <VerificationVideo />
          <MountedCheckHost />
        </>
      )}
      <View style={styles.header}>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>
            {String(Platform.OS) === 'harmony'
              ? 'HARMONYOS · SDK 57'
              : Platform.OS === 'ios'
                ? 'IOS · SDK 57'
                : Platform.OS === 'android'
                  ? 'ANDROID · SDK 57'
                  : `${String(Platform.OS).toUpperCase()} · SDK 57`}
          </Text>
        </View>
        <Text style={styles.title}>模块实验室</Text>
        <Text style={styles.subtitle}>
          选择一个模块包，运行其中的验证卡片，逐项查看每项原生能力的实际结果。
        </Text>
        <Text style={styles.count}>共收录 {MODULES.length} 个测试入口</Text>
      </View>

      <TextInput
        value={search}
        onChangeText={setSearch}
        placeholder="查找模块，例如视频、expo-camera"
        testID="module-search"
        placeholderTextColor="#707986"
        autoCorrect={false}
        autoCapitalize="none"
        style={{
          backgroundColor: palette.surface,
          borderRadius: 12,
          paddingHorizontal: 14,
          paddingVertical: 12,
          marginBottom: search.length > 0 ? 4 : 20,
          color: palette.text,
          fontSize: 15,
        }}
      />
      {search.length > 0 && (
        <Pressable onPress={() => setSearch('')}>
          <Text style={{ color: palette.signal, paddingVertical: 8, marginBottom: 12 }}>
            找到 {filtered.length} 个入口 · 清空筛选
          </Text>
        </Pressable>
      )}
      {MODULE_CATEGORIES.map((category) => {
        const modules = filtered.filter((module) => module.category === category);
        if (!modules.length) return null;
        return (
          <View key={category} style={styles.section}>
            <Text style={styles.sectionTitle}>{category}</Text>
            <View style={styles.list}>
              {modules.map((module) => (
                <Pressable
                  accessibilityHint={`打开 ${module.packageName} 的测试页面`}
                  accessibilityRole="button"
                  key={module.id}
                  onPress={() => router.push(`/module/${module.id}`)}
                  style={({ pressed }) => [styles.item, pressed && styles.itemPressed]}
                  testID={`home-open-${module.id}`}>
                  <View style={styles.itemCopy}>
                    <Text style={styles.itemTitle}>{module.title}</Text>
                    <Text numberOfLines={1} style={styles.itemPackage}>
                      {module.packageName}
                    </Text>
                    <Text numberOfLines={2} style={styles.itemSummary}>
                      {module.summary}
                    </Text>
                  </View>
                  <AntDesign color={palette.faint} name="right" size={15} />
                </Pressable>
              ))}
            </View>
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { backgroundColor: palette.canvas, paddingHorizontal: 16 },
  header: { gap: 9, paddingBottom: 26, paddingHorizontal: 4 },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: palette.signalSoft,
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  badgeText: { color: palette.signal, fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  title: {
    color: palette.text,
    fontSize: 34,
    fontWeight: '800',
    letterSpacing: -1,
    lineHeight: 40,
  },
  subtitle: { color: palette.muted, fontSize: 15, lineHeight: 22, maxWidth: 560 },
  count: { color: palette.faint, fontSize: 12, fontWeight: '600' },
  section: { gap: 9, marginBottom: 24 },
  sectionTitle: {
    color: palette.muted,
    fontSize: 13,
    fontWeight: '700',
    paddingHorizontal: 4,
    textTransform: 'uppercase',
  },
  list: { gap: 10 },
  item: {
    alignItems: 'center',
    backgroundColor: palette.surface,
    borderRadius: 16,
    elevation: 2,
    flexDirection: 'row',
    gap: 14,
    minHeight: 88,
    padding: 16,
    shadowColor: '#000000',
    shadowOffset: { height: 1, width: 0 },
    shadowOpacity: 0.07,
    shadowRadius: 4,
  },
  itemPressed: { opacity: 0.88, transform: [{ scale: 0.96 }] },
  itemCopy: { flex: 1, gap: 3 },
  itemTitle: { color: palette.text, fontSize: 17, fontWeight: '700' },
  itemPackage: { color: palette.signal, fontFamily: 'monospace', fontSize: 10 },
  itemSummary: { color: palette.muted, fontSize: 12, lineHeight: 17, marginTop: 2 },
});
