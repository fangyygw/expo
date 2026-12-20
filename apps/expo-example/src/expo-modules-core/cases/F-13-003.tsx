import { useState } from 'react';
import { StyleSheet, Text, View, type ViewProps } from 'react-native';
import { requireNativeViewManager } from 'expo-modules-core';
import { assertResult } from '../../validation/publicTypes';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';

const NativeBlur = requireNativeViewManager<ViewProps>('ExpoBlur', 'ExpoBlurView');
const expected = '通过 requireNativeViewManager 解析到原生 ExpoBlurView 并回传非零尺寸。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [layout, setLayout] = useState<{ width: number; height: number } | null>(null);
  const [log, setLog] = useState<string[]>([]);

  async function verify() {
    if (!layout) {
      throw new CaseConditionError('请等待目标视图回传 onLayout 布局尺寸。');
    }
    const entries = [
      `1. requireNativeViewManager('ExpoBlur', 'ExpoBlurView') -> ${typeof NativeBlur}`,
      `2. onLayout 回传尺寸：${layout.width} × ${layout.height} dp`,
    ];
    setLog(entries);
    assertResult(layout.width > 0 && layout.height > 0, '原生视图未产生有效布局');
    return entries.join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>宿主已注册 ExpoBlur 模块及 ExpoBlurView 原生视图。</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>1. 等待下方 NativeBlur 区域回传 onLayout 尺寸。</Text>
          <Text style={styles.text}>2. 点击「核对原生模糊视图」，查看日志与 Result 判定。</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="挂载已注册原生模糊视图">
        <View style={styles.previewFrame}>
          <NativeBlur
            style={styles.blurBox}
            onLayout={({ nativeEvent }) => setLayout(nativeEvent.layout)}
          />
        </View>
        <DataRow
          label="原生视图布局"
          value={layout ? `${layout.width} × ${layout.height} dp` : '等待 onLayout'}
        />
        {log.length > 0 ? (
          <View style={styles.logBox}>
            {log.map((line, index) => (
              <Text key={`${index}-${line}`} selectable style={styles.logText}>
                {line}
              </Text>
            ))}
          </View>
        ) : null}
        <ActionButton
          label="核对原生模糊视图"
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
  previewFrame: {
    borderColor: palette.line,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  blurBox: { width: '100%', height: 64 },
  logBox: {
    backgroundColor: palette.surfaceRaised,
    borderColor: palette.line,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 4,
    padding: 10,
  },
  logText: { color: palette.text, fontFamily: 'monospace', fontSize: 11, lineHeight: 16 },
});
