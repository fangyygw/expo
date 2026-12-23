import { SymbolView } from 'expo-symbols';
import type { SymbolType } from 'expo-symbols';
import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { CaseConditionError } from '../../registry';
import { ActionButton, ActionRow, DataRow, Note, palette } from '../../ui';
import { SymbolCase } from '../SymbolCase';
import { symbolCases } from '../config';
import { HARMONY_SYMBOLS, assertCondition, getSymbolNativeModule } from '../helpers';

const BASE_PALETTE = ['#007AFF', '#FF9500', '#34C759'];

export default function SymbolTintPriorityCase() {
  const [type, setType] = useState<SymbolType>('palette');
  const [tint, setTint] = useState<string | undefined>('#FF3B30');
  const [layout, setLayout] = useState<{ width: number; height: number } | null>(null);

  function execute(): string {
    if (Platform.OS === 'android') {
      throw new CaseConditionError('type 与多色调色板（palette / multicolor）着色优先级在 Expo SDK 57 中仅支持 iOS 与 HarmonyOS，Android 不适用。');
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
      '着色预览 SymbolView 尚未完成有效非零尺寸布局。'
    );

    return [
      `[1/2] 前置检查通过：ohos_folder_badge_plus 可用，布局 ${Math.round(layout.width)}×${Math.round(layout.height)}`,
      `[2/2] 当前配置：type=${type}，tintColor=${tint ?? 'undefined（已移除）'}，colors=${BASE_PALETTE.join(', ')}`,
      '目视核对要点：tintColor 覆盖 colors；transparent 时图形不可见；移除 tintColor 后恢复调色板或系统配色。',
    ].join('\n');
  }

  return (
    <SymbolCase
      spec={symbolCases['F-03-002']}
      execute={execute}
      manual
      extraContent={(
        <>
          <View style={styles.preview}>
            <SymbolView
              accessibilityLabel="着色优先级预览"
              colors={BASE_PALETTE}
              fallback={<Text style={styles.fallback}>图标不可用</Text>}
              name={HARMONY_SYMBOLS.folder}
              onLayout={({ nativeEvent }) => {
                const { width, height } = nativeEvent.layout;
                setLayout({ width, height });
              }}
              size={88}
              tintColor={tint}
              type={type}
            />
          </View>
          <DataRow label="type" value={type} />
          <DataRow label="tintColor" value={tint ?? '未设置（恢复 colors / 系统默认）'} />
          <DataRow label="底层 colors" value={BASE_PALETTE.join(', ')} />
          {Platform.OS === 'android' ? (
            <Note>type 与多色 colors 着色优先级仅适用于 iOS 与 HarmonyOS；Android 仅支持基础单色 tintColor（已在 F-01 / F-02 覆盖）。请直接点击下方「{symbolCases['F-03-002'].action}」确认进入「条件不满足」。</Note>
          ) : (
            <>
              <ActionRow>
                <ActionButton
                  label="palette 模式"
                  tone={type === 'palette' ? 'primary' : 'secondary'}
                  onPress={() => setType('palette')}
                />
                <ActionButton
                  label="hierarchical 模式"
                  tone={type === 'hierarchical' ? 'primary' : 'secondary'}
                  onPress={() => setType('hierarchical')}
                />
                <ActionButton
                  label="multicolor 模式"
                  tone={type === 'multicolor' ? 'primary' : 'secondary'}
                  onPress={() => setType('multicolor')}
                />
              </ActionRow>
              <ActionRow>
                <ActionButton label="红色覆盖" tone={tint === '#FF3B30' ? 'primary' : 'secondary'} onPress={() => setTint('#FF3B30')} />
                <ActionButton label="品牌蓝" tone={tint === '#007AFF' ? 'primary' : 'secondary'} onPress={() => setTint('#007AFF')} />
                <ActionButton label="全透明" tone={tint === 'transparent' ? 'primary' : 'secondary'} onPress={() => setTint('transparent')} />
                <ActionButton label="移除 tint" tone={tint === undefined ? 'primary' : 'secondary'} onPress={() => setTint(undefined)} />
              </ActionRow>
              <Note>
                tintColor 优先于 colors；设为 transparent 时图形应完全消失；移除 tintColor 后在 palette 下应恢复三色调色板，在 multicolor 下应恢复系统多色。
              </Note>
            </>
          )}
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
