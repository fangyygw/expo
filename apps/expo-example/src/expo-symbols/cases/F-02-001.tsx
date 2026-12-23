import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { CaseConditionError } from '../../registry';
import { ActionButton, ActionRow, DataRow, Note, palette } from '../../ui';
import { SymbolCase } from '../SymbolCase';
import { symbolCases } from '../config';
import { HARMONY_SYMBOLS, assertCondition, getSymbolNativeModule } from '../helpers';

const SIZE_OPTIONS = [24, 48, 72, 96, 0] as const;

export default function SymbolSizeLayoutCase() {
  const [size, setSize] = useState<number>(48);
  const [customBox, setCustomBox] = useState(false);
  const [layout, setLayout] = useState<{ width: number; height: number } | null>(null);

  const customHint =
    Platform.OS === 'ios'
      ? 'iOS 按 scaleAspectFit 等比适配 120×120 的容器，图形居中。'
      : `图形按 ${size} 的尺寸在 120×120 的容器内居中显示。`;

  const layoutText = layout ? `${Math.round(layout.width)} × ${Math.round(layout.height)}` : '等待 onLayout';

  function execute(): string {
    if (String(Platform.OS) === 'harmony') {
      const nativeModule = getSymbolNativeModule();
      assertCondition(nativeModule !== null, '未检测到 SymbolModule 原生模块。');
      assertCondition(
        nativeModule.isSymbolAvailable?.('house_fill') === true,
        'house_fill 系统符号不可用。'
      );
    }
    if (size === 0 && String(Platform.OS) !== 'harmony') {
      throw new CaseConditionError(
        'size=0 隐藏图形为 HarmonyOS SymbolView 扩展特性；上游 iOS 将 size=0 回退为默认 24，上游 Android 文本测量不支持 0 字号。'
      );
    }
    assertCondition(layout !== null, 'SymbolView 尚未触发 onLayout 布局回调。');

    const expectedDim = customBox ? 120 : size;
    const measuredW = Math.round(layout.width);
    const measuredH = Math.round(layout.height);
    assertCondition(
      Math.abs(measuredW - expectedDim) <= 2 && Math.abs(measuredH - expectedDim) <= 2,
      `容器尺寸不匹配：预期 ${expectedDim} × ${expectedDim}，实测 ${measuredW} × ${measuredH}。`
    );

    return [
      String(Platform.OS) === 'harmony'
        ? '[1/2] 原生模块与符号检查通过，house_fill 可用'
        : '[1/2] SymbolView 已完成布局',
      `[2/2] 布局尺寸断言通过：size=${size}，style 覆盖=${String(customBox)}，预期 ${expectedDim}×${expectedDim}，实测 ${measuredW}×${measuredH}`,
      size === 0
        ? '目视核对要点：size=0 时图形应完全隐藏。'
        : customBox
          ? customHint
          : `目视核对要点：字形应随 size=${size}vp 正常缩放显示。`,
    ].join('\n');
  }

  return (
    <SymbolCase
      spec={symbolCases['F-02-001']}
      execute={execute}
      manual
      extraContent={(
        <>
          <View style={styles.stage}>
            {Platform.OS === 'android' && size === 0
              ? (
                  <View
                    style={[{ width: 0, height: 0 }, customBox ? styles.overrideBox : null]}
                    onLayout={({ nativeEvent }) => {
                      const { width, height } = nativeEvent.layout;
                      setLayout({ width, height });
                    }}
                  />
                )
              : (
                  <View
                    onLayout={
                      Platform.OS === 'android'
                        ? ({ nativeEvent }) => {
                            const { width, height } = nativeEvent.layout;
                            setLayout({ width, height });
                          }
                        : undefined
                    }
                  >
                    <SymbolView
                      name={HARMONY_SYMBOLS.home}
                      size={size}
                      resizeMode={Platform.OS === 'ios' ? 'scaleAspectFit' : undefined}
                      tintColor={palette.signal}
                      style={[
                        size > 0 || customBox ? styles.symbolFrame : null,
                        customBox ? styles.overrideBox : null,
                      ]}
                      onLayout={({ nativeEvent }) => {
                        const { width, height } = nativeEvent.layout;
                        setLayout({ width, height });
                      }}
                      fallback={<Text style={styles.fallback}>图标不可用</Text>}
                    />
                  </View>
                )}
          </View>
          <ActionRow>
            {SIZE_OPTIONS.map(option => (
              <ActionButton
                key={option}
                label={option === 0 ? 'size=0（隐藏）' : `size=${option}`}
                tone={size === option ? 'primary' : 'secondary'}
                onPress={() => setSize(option)}
              />
            ))}
          </ActionRow>
          <ActionRow>
            <ActionButton
              label={customBox ? '恢复默认 size×size 容器' : '应用 style 120×120 容器'}
              tone="secondary"
              onPress={() => setCustomBox(value => !value)}
            />
          </ActionRow>
          <DataRow label="当前 size" value={`${size} vp`} />
          <DataRow label="自定义容器 style" value={customBox ? '120 × 120（虚线框内居中）' : '未设置（默认 size × size）'} />
          <DataRow label="onLayout 尺寸" value={layoutText} />
          <Note>{size === 0 ? 'size=0 时隐藏图形。' : customBox ? customHint : '默认容器宽高与 size 一致。'}</Note>
        </>
      )}
    />
  );
}

const styles = StyleSheet.create({
  stage: {
    alignItems: 'center',
    backgroundColor: palette.surfaceRaised,
    borderRadius: 12,
    height: 152,
    justifyContent: 'center',
  },
  symbolFrame: {
    borderColor: palette.signal,
    borderRadius: 8,
    borderStyle: 'dashed',
    borderWidth: 1,
  },
  overrideBox: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 120,
    width: 120,
  },
  fallback: {
    color: palette.muted,
    fontSize: 13,
  },
});
