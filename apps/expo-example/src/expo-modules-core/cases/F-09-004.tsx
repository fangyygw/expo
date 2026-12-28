import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { verifyUIRefs } from '../../validation/workletChecks';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';

const expected = 'Worklet 可解析仍有效的图片引用，释放后旧引用不可用。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [log, setLog] = useState<string[]>([]);

  async function verify() {
    const entries = [
      '1. 调用 installOnUIRuntime(holder) 安装原生模块代理（验证重复调用幂等）',
      '2. 在 Worklet 中读取已加载图片共享引用并校验尺寸',
      '3. 释放引用后再次在 Worklet 中解析，确认旧 ID 已失效',
    ];
    setLog(entries);
    const result = await verifyUIRefs();
    const finalEntries = [...entries, `4. 校验结果：${result}`];
    setLog(finalEntries);
    return finalEntries.join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>宿主应用需集成 react-native-worklets 支持与内置测试图片资源。</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>1. 点击「安装并使用 UI Runtime」。</Text>
          <Text style={styles.text}>2. 查看交互测试步骤日志与 Result 判定。</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="安装并使用 UI Runtime">
        <DataRow label="已执行步骤" value={log.length > 0 ? `${log.length} 步` : '未执行'} />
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
          label="安装并使用 UI Runtime"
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
