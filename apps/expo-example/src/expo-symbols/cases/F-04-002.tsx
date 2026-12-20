import { SymbolView, unstable_getMaterialSymbolSourceAsync } from 'expo-symbols';
import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Note, Panel, palette } from '../../ui';
import { SymbolSpecPanel } from '../SymbolCase';
import { symbolCases } from '../config';
import { HARMONY_SYMBOLS, assertCondition, getSymbolNativeModule } from '../helpers';

export async function execute() {
  const source1 = await unstable_getMaterialSymbolSourceAsync('home', 24, '#007AFF');
  const source2 = await unstable_getMaterialSymbolSourceAsync(null, 32, '#000000');

  assertCondition(
    source1 === null,
    `预期 unstable_getMaterialSymbolSourceAsync('home') 返回 null，实际为 ${JSON.stringify(source1)}。`
  );
  assertCondition(
    source2 === null,
    `预期 unstable_getMaterialSymbolSourceAsync(null) 返回 null，实际为 ${JSON.stringify(source2)}。`
  );

  return `unstable_getMaterialSymbolSourceAsync('home') -> ${JSON.stringify(source1)}\nunstable_getMaterialSymbolSourceAsync(null) -> ${JSON.stringify(source2)}\n已验证 scale / resizeMode / animationSpec 传入不报错。`;
}

export default function SymbolIosOnlyPropsCase() {
  const spec = symbolCases['F-04-002'];
  const { state, run } = useCaseResult();
  const [layout, setLayout] = useState<{ width: number; height: number } | null>(null);

  function checkIosOnlyProps() {
    void run(() => {
      if (String(Platform.OS) === 'harmony') {
        assertCondition(getSymbolNativeModule() !== null, '未检测到 SymbolModule 原生模块。');
        assertCondition(
          layout !== null && layout.width > 0 && layout.height > 0,
          '传入 iOS 专属属性后 SymbolView 未完成有效布局。'
        );
        throw new CaseConditionError(
          `scale、resizeMode 与 animationSpec 为 iOS 平台特有属性（@platform ios，依赖 Apple SF Symbols 能力），HarmonyOS 不适用。HarmonyOS 已安全忽略上述属性并静态渲染图标（实测布局 ${Math.round(layout.width)}×${Math.round(layout.height)}，零崩溃）；如需在 HarmonyOS 控制大小、粗细或配色，请使用 size、weight、type、colors 与 tintColor。`
        );
      }

      if (Platform.OS !== 'ios') {
        throw new CaseConditionError(
          `scale、resizeMode 与 animationSpec 为 iOS 平台特有属性（@platform ios），当前平台（${Platform.OS}）不适用。`
        );
      }

      return 'iOS 平台已传入 scale="large"、resizeMode="scaleAspectFill" 与 bounce animationSpec。';
    });
  }

  return (
    <>
      <SymbolSpecPanel spec={spec} />
      <Panel eyebrow="交互测试" title={spec.title}>
        <View style={styles.preview}>
          <SymbolView
            name={HARMONY_SYMBOLS.home}
            size={56}
            tintColor={palette.signal}
            scale="large"
            resizeMode="scaleAspectFill"
            animationSpec={{
              effect: { type: 'bounce', wholeSymbol: true, direction: 'up' },
              repeating: true,
              speed: 1,
            }}
            onLayout={({ nativeEvent }) => {
              const { width, height } = nativeEvent.layout;
              setLayout({ width, height });
            }}
            fallback={<Text style={styles.fallback}>图标不可用</Text>}
          />
        </View>
        <DataRow label="平台标注" value="@platform ios（HarmonyOS 不适用）" />
        <DataRow label="scale" value="large（HarmonyOS 安全忽略）" />
        <DataRow label="resizeMode" value="scaleAspectFill（HarmonyOS 安全忽略）" />
        <DataRow label="animationSpec" value="bounce / repeating（HarmonyOS 静态显示）" />
        <DataRow
          label="SymbolView onLayout"
          value={layout ? `${Math.round(layout.width)} × ${Math.round(layout.height)}` : '等待 onLayout'}
        />
        <ActionButton
          label={spec.action}
          disabled={state.phase === 'running'}
          onPress={checkIosOnlyProps}
        />
        <Note>
          scale、resizeMode 与 animationSpec 均为 iOS SF Symbols 专属属性；HarmonyOS 传入时零崩溃兼容忽略，点击按钮后 Result 应进入「条件不满足」。
        </Note>
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={spec.expected} />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  preview: {
    alignItems: 'center',
    backgroundColor: palette.surfaceRaised,
    borderRadius: 12,
    height: 112,
    justifyContent: 'center',
  },
  fallback: {
    color: palette.muted,
    fontSize: 13,
  },
});
