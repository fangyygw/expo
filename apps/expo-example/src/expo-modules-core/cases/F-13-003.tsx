import { StyleSheet, Text, View } from 'react-native';
import { requireNativeViewManager } from 'expo-modules-core';
import { useState } from 'react';
import type { ViewProps } from 'react-native';
import { assertResult } from '../../validation/publicTypes';
const NativeBlur = requireNativeViewManager<ViewProps>('ExpoBlur', 'ExpoBlurView');
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';
const expected = '解析到原生视图并回传非零尺寸。';
export default function TestCase() {
  const { state, run } = useCaseResult();
  const [layout, setLayout] = useState<{ width: number; height: number } | null>(null);
  async function verify() {
    if (!layout) throw new CaseConditionError('请等待目标视图回传布局。');
    assertResult(layout.width > 0 && layout.height > 0, '原生视图未产生有效布局');
    return layout.width + ' × ' + layout.height + ' dp';
  }
  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'使用内置 Demo 样本。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「挂载已注册原生模糊视图」。'}</Text>
          <Text style={styles.text}>{'2. 对照 Result 中的返回值或事件与下方预期。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'挂载已注册原生模糊视图'}>
        <NativeBlur
          style={{ width: '100%', height: 64 }}
          onLayout={({ nativeEvent }) => setLayout(nativeEvent.layout)}
        />
        <DataRow
          label="原生视图布局"
          value={layout ? layout.width + ' × ' + layout.height : '等待 onLayout'}
        />
        <ActionButton
          label={'挂载已注册原生模糊视图'}
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={expected} state={state} />
      </Panel>
    </>
  );
}
const styles = StyleSheet.create({
  block: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: palette.text, fontSize: 13, lineHeight: 20 },
});
