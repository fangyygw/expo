import { SymbolView } from 'expo-symbols';
import type { SymbolType } from 'expo-symbols';
import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import type { ColorValue } from 'react-native';
import { CaseConditionError } from '../../registry';
import { ActionButton, ActionRow, DataRow, Note, palette } from '../../ui';
import { SymbolCase } from '../SymbolCase';
import { symbolCases } from '../config';
import { ALL_SYMBOL_TYPES, HARMONY_SYMBOLS, assertCondition, getSymbolNativeModule } from '../helpers';

type PalettePreset = {
  id: string;
  label: string;
  colors: ColorValue | ColorValue[] | undefined;
  summary: string;
};

const PALETTE_PRESETS: readonly PalettePreset[] = [
  {
    id: 'three',
    label: '三色调色板',
    colors: ['#007AFF', '#FF9500', '#34C759'],
    summary: '[#007AFF, #FF9500, #34C759]',
  },
  {
    id: 'four',
    label: '四色（截断取前三）',
    colors: ['#AF52DE', '#FF2D55', '#32ADE6', '#000000'],
    summary: '[#AF52DE, #FF2D55, #32ADE6, #000000]（仅生效前三）',
  },
  {
    id: 'singleArray',
    label: '单色数组（退回默认）',
    colors: ['#FF9500'],
    summary: '[#FF9500]（少于 2 色，保持默认单色）',
  },
  {
    id: 'singleString',
    label: '单色字符串（退回默认）',
    colors: '#FF3B30',
    summary: '"#FF3B30"（单色字符串，保持默认单色）',
  },
  {
    id: 'empty',
    label: '清空 colors',
    colors: [],
    summary: '[]（未设置调色板）',
  },
];

export default function SymbolTypePaletteCase() {
  const [type, setType] = useState<SymbolType>('palette');
  const [presetIndex, setPresetIndex] = useState(0);
  const [layout, setLayout] = useState<{ width: number; height: number } | null>(null);
  const preset = PALETTE_PRESETS[presetIndex] ?? PALETTE_PRESETS[0]!;

  function execute(): string {
    if (Platform.OS === 'android') {
      throw new CaseConditionError('type 与多色调色板（palette / multicolor）在 Expo SDK 57 中仅支持 iOS 与 HarmonyOS，Android 不适用。');
    }
    if (String(Platform.OS) === 'harmony') {
      const nativeModule = getSymbolNativeModule();
      assertCondition(nativeModule !== null, '未检测到 SymbolModule 原生模块。');
      assertCondition(
        nativeModule.isSymbolAvailable?.('ohos_folder_badge_plus') === true,
        'ohos_folder_badge_plus 系统符号不可用。'
      );
    }
    assertCondition(
      layout !== null && layout.width > 0 && layout.height > 0,
      '多色文件夹 SymbolView 尚未完成有效非零尺寸布局。'
    );

    return [
      `[1/2] 前置检查通过：ohos_folder_badge_plus 可用，布局 ${Math.round(layout.width)}×${Math.round(layout.height)}`,
      `[2/2] 当前配置：type=${type}，colors=${preset.summary}`,
      '目视核对要点：核对 monochrome 单色、hierarchical 分层透明、palette 2~3 色调色板与 multicolor 系统多色效果。',
    ].join('\n');
  }

  return (
    <SymbolCase
      spec={symbolCases['F-03-001']}
      execute={execute}
      manual
      extraContent={(
        <>
          <View style={styles.preview}>
            <SymbolView
              accessibilityLabel="多色文件夹图标"
              colors={preset.colors}
              fallback={<Text style={styles.fallback}>系统缺少 ohos_folder_badge_plus 图标</Text>}
              name={HARMONY_SYMBOLS.folder}
              onLayout={({ nativeEvent }) => {
                const { width, height } = nativeEvent.layout;
                setLayout({ width, height });
              }}
              size={88}
              type={type}
            />
          </View>
          <DataRow label="type" value={type} />
          <DataRow label="colors" value={preset.summary} />
          <ActionRow>
            {ALL_SYMBOL_TYPES.map(item => (
              <ActionButton
                key={item}
                label={item}
                tone={type === item ? 'primary' : 'secondary'}
                onPress={() => setType(item)}
              />
            ))}
          </ActionRow>
          <ActionRow>
            {PALETTE_PRESETS.map((item, idx) => (
              <ActionButton
                key={item.id}
                label={item.label}
                tone={presetIndex === idx ? 'primary' : 'secondary'}
                onPress={() => setPresetIndex(idx)}
              />
            ))}
          </ActionRow>
          <Note>colors 仅在 type=&quot;palette&quot; 且未设置 tintColor 时生效，至少 2 色才启用多色调色板，最多取前 3 色。</Note>
        </>
      )}
    />
  );
}

const styles = StyleSheet.create({
  preview: {
    alignItems: 'center',
    backgroundColor: palette.surfaceRaised,
    borderRadius: 12,
    height: 136,
    justifyContent: 'center',
  },
  fallback: {
    color: palette.muted,
    fontSize: 13,
  },
});
