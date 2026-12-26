// Substitute only in the disposable default-template application.
import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

type Check = [label: string, inspect: () => unknown];

const checks: Check[] = [
  ['Image', () => require('expo-image').Image],
  ['SplashScreen', () => require('expo-splash-screen').hideAsync],
  ['Linking', () => require('expo-linking').createURL('explore')],
  ['Router', () => require('expo-router').router.push],
  ['Blur', () => require('expo-blur').BlurView],
  ['LinearGradient', () => require('expo-linear-gradient').LinearGradient],
  ['Symbols', () => require('expo-symbols').SymbolView],
  ['Audio', () => require('expo-audio').useAudioPlayer],
  ['Camera', () => require('expo-camera').CameraView],
  ['ImagePicker', () => require('expo-image-picker').launchImageLibraryAsync],
  ['MediaLibrary', () => require('expo-media-library').getPermissionsAsync],
  ['Video', () => require('expo-video').VideoView],
  ['LocalAuthentication', () => require('expo-local-authentication').authenticateAsync],
  ['SecureStore', () => require('expo-secure-store').getItemAsync],
  ['SQLite', () => require('expo-sqlite').openDatabaseSync],
  ['GL', () => require('expo-gl').GLView],
  [
    'SQLite · insert / select',
    () => {
      const db = require('expo-sqlite').openDatabaseSync(':memory:');
      try {
        db.execSync('CREATE TABLE sample (id INTEGER); INSERT INTO sample VALUES (57);');
        return db.getFirstSync('SELECT id FROM sample')?.id === 57;
      } finally {
        db.closeSync();
      }
    },
  ],
];

type Result = { label: string; error?: string };

export default function CheckScreen() {
  const [results, setResults] = useState<Result[]>([]);
  useEffect(() => {
    setResults(
      checks.map(([label, inspect]) => {
        try {
          if (!inspect()) throw new Error('Missing export or unexpected result');
          return { label };
        } catch (e) {
          return { label, error: String(e) };
        }
      })
    );
  }, []);
  const passed = results.filter((r) => !r.error).length;
  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.list}>
      <Text style={styles.caption}>EXPO SDK 57 / HARMONYOS</Text>
      <Text style={styles.title}>
        Module checks {passed} / {checks.length}
      </Text>
      {results.map(({ label, error }) => (
        <View key={label} style={styles.row}>
          <Text style={styles.label}>{label}</Text>
          <Text style={[styles.status, error ? styles.error : null]}>{error || 'PASS'}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { backgroundColor: '#f5f8ff' },
  list: { paddingHorizontal: 24, paddingTop: 58, paddingBottom: 90 },
  caption: { fontSize: 12, letterSpacing: 1.3, fontWeight: '700', color: '#2255b2' },
  title: { fontSize: 23, fontWeight: '700', marginTop: 7, marginBottom: 15, color: '#102044' },
  row: {
    paddingVertical: 7,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: '#cad8ed',
  },
  label: { fontSize: 15, color: '#273e64' },
  status: { fontSize: 13, fontWeight: '600', color: '#007457' },
  error: { color: '#bc2828', flex: 1, marginLeft: 10 },
});
