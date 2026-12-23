import { SymbolView } from 'expo-symbols';
import type { SymbolViewProps, SymbolWeight } from 'expo-symbols';
import boldWeight from 'expo-symbols/androidWeights/bold';
import extraLightWeight from 'expo-symbols/androidWeights/extraLight';
import lightWeight from 'expo-symbols/androidWeights/light';
import mediumWeight from 'expo-symbols/androidWeights/medium';
import regularWeight from 'expo-symbols/androidWeights/regular';
import semiBoldWeight from 'expo-symbols/androidWeights/semiBold';
import thinWeight from 'expo-symbols/androidWeights/thin';
import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { ActionButton, ActionRow, DataRow, Note, palette } from '../../ui';
import { SymbolCase } from '../SymbolCase';
import { symbolCases } from '../config';
import { ALL_SYMBOL_WEIGHTS, HARMONY_SYMBOLS, assertCondition, getSymbolNativeModule } from '../helpers';

const WEIGHT_MAP: Record<SymbolWeight, number> = {
  unspecified: 400,
  ultraLight: 100,
  thin: 200,
  light: 300,
  regular: 400,
  medium: 500,
  semibold: 600,
  bold: 700,
  heavy: 800,
  black: 900,
};

const ANDROID_WEIGHT_MAP: Record<SymbolWeight, typeof regularWeight> = {
  unspecified: regularWeight,
  ultraLight: thinWeight,
  thin: extraLightWeight,
  light: lightWeight,
  regular: regularWeight,
  medium: mediumWeight,
  semibold: semiBoldWeight,
  bold: boldWeight,
  heavy: boldWeight,
  black: boldWeight,
};

function resolvePlatformWeight(weight: SymbolWeight): NonNullable<SymbolViewProps['weight']> {
  if (Platform.OS === 'android') {
    return { ios: weight, android: ANDROID_WEIGHT_MAP[weight] };
  }
  return weight;
}

const OBJECT_WEIGHT: NonNullable<SymbolViewProps['weight']> = {
  ios: 'bold',
  android: boldWeight,
};

export default function SymbolWeightCase() {
  const [selected, setSelected] = useState<SymbolWeight | 'object'>('regular');
  const [previewLayout, setPreviewLayout] = useState<{ width: number; height: number } | null>(null);
  const activeWeight: SymbolViewProps['weight'] =
    selected === 'object' ? OBJECT_WEIGHT : resolvePlatformWeight(selected);
  const activeNumeric = selected === 'object' ? 400 : WEIGHT_MAP[selected];

  function execute(): string {
    if (String(Platform.OS) === 'harmony') {
      const nativeModule = getSymbolNativeModule();
      assertCondition(nativeModule !== null, '未检测到 SymbolModule 原生模块。');
      assertCondition(
        nativeModule.isSymbolAvailable?.('ohos_wifi') === true,
        'ohos_wifi 系统符号不可用。'
      );
    }
    assertCondition(
      previewLayout !== null && previewLayout.width > 0 && previewLayout.height > 0,
      '大图字重预览 SymbolView 尚未完成有效非零尺寸布局。'
    );

    return [
      `[1/2] 前置检查通过：ohos_wifi 可用，大图布局 ${Math.round(previewLayout.width)}×${Math.round(previewLayout.height)}`,
      `[2/2] 字重配置：已渲染全部 ${ALL_SYMBOL_WEIGHTS.length} 档字重对照矩阵；当前选中 weight=${selected}（映射系统字重 ${activeNumeric}）`,
      '目视核对要点：对比 ultraLight(100) 到 black(900) 的笔画粗细变化，以及平台对象回退 400 无报错。',
    ].join('\n');
  }

  return (
    <SymbolCase
      spec={symbolCases['F-02-002']}
      execute={execute}
      manual
      extraContent={(
        <>
          <View style={styles.matrix}>
            {ALL_SYMBOL_WEIGHTS.map(weight => (
              <View key={weight} style={styles.matrixItem}>
                <SymbolView
                  name={HARMONY_SYMBOLS.wifi}
                  size={34}
                  tintColor={palette.text}
                  weight={resolvePlatformWeight(weight)}
                />
                <Text style={styles.matrixLabel}>{weight}</Text>
                <Text style={styles.matrixSub}>{WEIGHT_MAP[weight]}</Text>
              </View>
            ))}
          </View>
          <View style={styles.preview}>
            <View
              onLayout={
                Platform.OS === 'android'
                  ? ({ nativeEvent }) => {
                      const { width, height } = nativeEvent.layout;
                      setPreviewLayout({ width, height });
                    }
                  : undefined
              }
            >
              <SymbolView
                key={Platform.OS === 'android' ? String(selected) : 'preview'}
                name={HARMONY_SYMBOLS.wifi}
                size={72}
                tintColor={palette.signal}
                weight={activeWeight}
                onLayout={({ nativeEvent }) => {
                  const { width, height } = nativeEvent.layout;
                  setPreviewLayout({ width, height });
                }}
                fallback={<Text style={styles.fallback}>图标不可用</Text>}
              />
            </View>
          </View>
          <DataRow label="当前 weight" value={selected === 'object' ? '{ ios: "bold", android: ... }' : selected} />
          <DataRow label="映射系统字重" value={String(activeNumeric)} />
          <ActionRow>
            <ActionButton label="ultraLight (100)" tone={selected === 'ultraLight' ? 'primary' : 'secondary'} onPress={() => setSelected('ultraLight')} />
            <ActionButton label="regular (400)" tone={selected === 'regular' ? 'primary' : 'secondary'} onPress={() => setSelected('regular')} />
            <ActionButton label="bold (700)" tone={selected === 'bold' ? 'primary' : 'secondary'} onPress={() => setSelected('bold')} />
            <ActionButton label="black (900)" tone={selected === 'black' ? 'primary' : 'secondary'} onPress={() => setSelected('black')} />
            <ActionButton label="平台对象 (iOS/Android 700 · 鸿蒙回退 400)" tone={selected === 'object' ? 'primary' : 'secondary'} onPress={() => setSelected('object')} />
          </ActionRow>
          <Note>iOS / HarmonyOS 使用字符串字重（100~900，能否明显变重取决于系统图标是否提供多字重）；Android 通过 expo-symbols/androidWeights/* 映射 100~700（heavy/black 上限为 700Bold），传入平台对象时鸿蒙回退为 400。</Note>
        </>
      )}
    />
  );
}

const styles = StyleSheet.create({
  matrix: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  matrixItem: {
    alignItems: 'center',
    backgroundColor: palette.surfaceRaised,
    borderRadius: 10,
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 10,
    width: '31%',
  },
  matrixLabel: {
    color: palette.text,
    fontSize: 11,
    fontWeight: '600',
  },
  matrixSub: {
    color: palette.faint,
    fontSize: 10,
  },
  preview: {
    alignItems: 'center',
    backgroundColor: palette.surfaceRaised,
    borderRadius: 12,
    height: 116,
    justifyContent: 'center',
  },
  fallback: {
    color: palette.muted,
    fontSize: 13,
  },
});
