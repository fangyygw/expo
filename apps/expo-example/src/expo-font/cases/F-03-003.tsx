import AntDesign from '@expo/vector-icons/AntDesign';
import * as Font from 'expo-font';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { palette } from '../../ui';
import { FontCase } from '../FontCase';
import { fontCases } from '../config';
import { assertFontState, bundledFamily, fontSource } from '../fixtures';

const runtimeFamily = 'ExpoExampleTextIcons';
const codePoint = AntDesign.glyphMap.experiment;
const glyph = typeof codePoint === 'number' ? String.fromCodePoint(codePoint) : codePoint;

async function execute() {
  assertFontState(bundledFamily, true);
  await Font.loadAsync(runtimeFamily, fontSource);
  assertFontState(runtimeFamily, true);
  return '两个字体系列均已注册，请比较下方的字形。';
}

export default function FontTextCase() {
  useEffect(() => {
    return () => {
      void Font.unloadAsync(runtimeFamily).catch(() => {});
    };
  }, []);

  return (
    <FontCase
      spec={fontCases['F-03-003']}
      execute={execute}
      preview={(
        <View style={styles.previewRow}>
          <View style={styles.specimen}>
            <Text style={[styles.glyph, { fontFamily: bundledFamily }]}>{glyph}</Text>
            <Text style={styles.caption}>预打包字体（{bundledFamily}）</Text>
          </View>
          <View style={styles.specimen}>
            <Text style={[styles.glyph, { fontFamily: runtimeFamily }]}>{glyph}</Text>
            <Text style={styles.caption}>运行时加载（{runtimeFamily}）</Text>
          </View>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  previewRow: {
    flexDirection: 'row',
    gap: 12,
  },
  specimen: {
    alignItems: 'center',
    backgroundColor: palette.surfaceRaised,
    borderColor: palette.line,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    flex: 1,
    gap: 6,
    padding: 14,
  },
  glyph: {
    color: palette.signal,
    fontSize: 42,
  },
  caption: {
    color: palette.muted,
    fontSize: 12,
    textAlign: 'center',
  },
});
