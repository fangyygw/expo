import { SymbolView, type HarmonySymbolName } from 'expo-symbols';
import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { ActionButton, ActionRow, DataRow, Field, Note, palette } from '../../ui';
import { SymbolCase } from '../SymbolCase';
import { symbolCases } from '../config';
import { HARMONY_SYMBOLS, assertCondition, getSymbolNativeModule, harmonySymbol } from '../helpers';

const PRESET_SYMBOLS: Record<string, HarmonySymbolName> = {
  house_fill: HARMONY_SYMBOLS.home,
  ohos_wifi: HARMONY_SYMBOLS.wifi,
  ohos_folder_badge_plus: HARMONY_SYMBOLS.folder,
  missing_symbol_for_test: HARMONY_SYMBOLS.missing,
};

export default function SymbolDynamicNameCase() {
  const [name, setName] = useState('house_fill');
  const [mounted, setMounted] = useState(true);
  const [layoutSize, setLayoutSize] = useState<{ width: number; height: number } | null>(null);

  const symbol = PRESET_SYMBOLS[name] ?? harmonySymbol(name);
  const layoutText = layoutSize
    ? `${Math.round(layoutSize.width)} × ${Math.round(layoutSize.height)}`
    : '等待 onLayout';

  function execute(): string {
    let available: boolean | undefined;
    if (String(Platform.OS) === 'harmony') {
      const nativeModule = getSymbolNativeModule();
      assertCondition(nativeModule !== null, '未检测到 SymbolModule 原生模块。');
      assertCondition(
        typeof nativeModule.isSymbolAvailable === 'function',
        'SymbolModule.isSymbolAvailable 不可用。'
      );
      available = nativeModule.isSymbolAvailable(name);
      if (mounted && available) {
        assertCondition(
          layoutSize !== null && layoutSize.width > 0 && layoutSize.height > 0,
          '有效符号已挂载，但 SymbolView 尚未返回非零 onLayout 尺寸。'
        );
      }
    } else if (mounted && name !== 'missing_symbol_for_test' && name.length > 0) {
      assertCondition(
        layoutSize !== null && layoutSize.width > 0 && layoutSize.height > 0,
        '有效符号已挂载，但 SymbolView 尚未返回非零 onLayout 尺寸。'
      );
    }

    const availableText = available === undefined ? '非鸿蒙平台跳过' : String(available);
    return [
      `[前置检查通过] name="${name || '(空)'}"，isSymbolAvailable=${availableText}`,
      `挂载状态：${mounted ? '已挂载' : '已卸载'}，onLayout=${layoutText}`,
      mounted
        ? available !== false
          ? '目视核对要点：预览区应正确渲染该系统符号，切换其他有效名称时即时更新无闪烁。'
          : '目视核对要点：当前名称不可用，预览区应显示「图标不可用（fallback）」占位文本。'
        : '目视核对要点：组件已卸载，预览区应显示「组件已卸载」，重新挂载后可恢复渲染。',
    ].join('\n');
  }

  return (
    <SymbolCase
      spec={symbolCases['F-01-002']}
      execute={execute}
      manual
      extraContent={(
        <>
          <View style={styles.preview}>
            {mounted
              ? (
                  <View
                    onLayout={
                      Platform.OS === 'android'
                        ? ({ nativeEvent }) => {
                            const { width, height } = nativeEvent.layout;
                            setLayoutSize({ width, height });
                          }
                        : undefined
                    }
                  >
                    <SymbolView
                      accessibilityLabel="系统图标预览"
                      fallback={<Text style={styles.fallback}>图标不可用（fallback）</Text>}
                      name={symbol}
                      onLayout={({ nativeEvent }) => {
                        const { width, height } = nativeEvent.layout;
                        setLayoutSize({ width, height });
                      }}
                      size={64}
                      tintColor={palette.signal}
                    />
                  </View>
                )
              : <Text style={styles.fallback}>组件已卸载</Text>}
          </View>
          <Field label="name.harmony" onChangeText={setName} value={name} placeholder="例如 house_fill" />
          <ActionRow>
            <ActionButton label="房屋" tone={name === 'house_fill' ? 'primary' : 'secondary'} onPress={() => setName('house_fill')} />
            <ActionButton label="Wi-Fi" tone={name === 'ohos_wifi' ? 'primary' : 'secondary'} onPress={() => setName('ohos_wifi')} />
            <ActionButton label="文件夹" tone={name === 'ohos_folder_badge_plus' ? 'primary' : 'secondary'} onPress={() => setName('ohos_folder_badge_plus')} />
            <ActionButton label="不存在的名称" tone={name === 'missing_symbol_for_test' ? 'primary' : 'secondary'} onPress={() => setName('missing_symbol_for_test')} />
          </ActionRow>
          <ActionRow>
            <ActionButton
              label={mounted ? '卸载组件' : '挂载组件'}
              onPress={() => {
                setMounted((value) => {
                  const next = !value;
                  if (!next) {
                    setLayoutSize(null);
                  }
                  return next;
                });
              }}
              tone="secondary"
            />
          </ActionRow>
          <DataRow label="当前名称" value={name || '(空字符串)'} />
          <DataRow label="挂载状态" value={mounted ? '已挂载' : '已卸载'} />
          <DataRow label="onLayout" value={layoutText} />
          <Note>切换不存在的名称应显示 fallback，切回有效名称无需重新挂载即可恢复图形显示。</Note>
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
    height: 128,
    justifyContent: 'center',
  },
  fallback: {
    color: palette.muted,
    fontSize: 13,
  },
});
