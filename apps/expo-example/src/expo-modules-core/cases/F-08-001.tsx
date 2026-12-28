import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { execute } from '../../validation/checks';
import { scenarios } from '../../validation/scenarios';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';

const expected = 'v4 两次互异；v5 与固定向量 2ed6657d-e927-568b-95e1-2665a8aea6a2 一致。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [log, setLog] = useState<string[]>([]);

  async function verify() {
    const entries = [
      '1. 生成两次 uuid.v4() 并校验格式与互异性',
      '2. 使用 DNS 命名空间计算 www.example.com 的 uuid.v5()',
      '3. 对比标准向量 2ed6657d-e927-568b-95e1-2665a8aea6a2',
    ];
    setLog(entries);
    const result = await execute(scenarios['expo-modules-core']![0]!);
    const finalEntries = [...entries, `4. 校验结果：${result}`];
    setLog(finalEntries);
    return finalEntries.join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>使用内置 DNS 命名空间与 www.example.com 测试样本。</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>1. 点击「核对 v4 和 v5」。</Text>
          <Text style={styles.text}>2. 查看交互测试步骤日志与 Result 自动判定。</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="原生 UUID 已知向量">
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
          label="核对 v4 和 v5"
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
