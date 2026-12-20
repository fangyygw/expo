import { useState } from 'react';
import { StyleSheet, Text, View, type ViewProps } from 'react-native';
import { Platform, requireNativeViewManager } from 'expo-modules-core';
import { assertResult } from '../../validation/publicTypes';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';

const MissingNativeView =
  String(Platform.OS) === 'harmony'
    ? requireNativeViewManager<ViewProps>('ExpoMissingModuleAudit', 'MissingView')
    : null;

const expected = '未注册视图在渲染阶段不抛出崩溃异常，而是输出告警并降级渲染普通 View 回传有效布局。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [layout, setLayout] = useState<{ width: number; height: number } | null>(null);
  const [log, setLog] = useState<string[]>([]);

  async function verify() {
    const os = String(Platform.OS);
    if (os !== 'harmony' || !MissingNativeView) {
      const msg = `当前平台为 ${os}，未注册视图降级回退断言仅针对 HarmonyOS NativeViewManagerAdapter。`;
      setLog([msg]);
      throw new CaseConditionError(msg);
    }
    if (!layout) {
      throw new CaseConditionError('请等待降级 View 回传 onLayout 布局尺寸。');
    }
    const entries = [
      '1. requireNativeViewManager("ExpoMissingModuleAudit", "MissingView") 未抛出异常',
      `2. 降级 <View> onLayout 尺寸：${layout.width} × ${layout.height} dp`,
    ];
    setLog(entries);
    assertResult(layout.width > 0 && layout.height > 0, '降级视图未产生有效布局');
    return entries.join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>验证未注册原生视图的 HarmonyOS 渲染降级行为（非 HarmonyOS 宿主显示条件不满足）。</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>1. 观察下方降级占位视图渲染且未触发红屏错误。</Text>
          <Text style={styles.text}>2. 点击「核对未注册视图降级」。</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="未注册视图渲染降级">
        {MissingNativeView ? (
          <MissingNativeView
            style={styles.fallbackBox}
            onLayout={({ nativeEvent }) => setLayout(nativeEvent.layout)}
          >
            <Text style={styles.text}>降级占位内容</Text>
          </MissingNativeView>
        ) : null}
        <DataRow
          label="降级视图布局"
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
          label="核对未注册视图降级"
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
  fallbackBox: {
    alignItems: 'center',
    backgroundColor: palette.surfaceRaised,
    borderColor: palette.line,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    height: 48,
    justifyContent: 'center',
    width: '100%',
  },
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
