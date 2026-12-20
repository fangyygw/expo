import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { execute, checks } from '../../validation/checks';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';

const expected = '引用解析正确，释放后旧 ID 无法再解析，播放器读回 1.5 倍速。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [log, setLog] = useState<string[]>([]);

  async function verify() {
    const entries = [
      '1. 安装 UI Runtime 并加载内置图片共享引用',
      '2. 在 Worklet 线程解析图片引用并校验 nativeRefType 与宽高',
      '3. 释放图片引用并确认旧 ID 在 Worklet 中无法再次解析',
      '4. 通过 Worklet 下发播放速率 1.5 指令并轮询播放器回读',
    ];
    setLog(entries);
    const result = await execute(checks['expo-modules-core']![2]!);
    const finalEntries = [...entries, `5. 校验结果：${result}`];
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
          <Text style={styles.text}>1. 点击「核对 Worklet 引用与释放」。</Text>
          <Text style={styles.text}>
            2. 查看交互测试步骤日志，核对引用解析、释放后失效及播放速率指令回读。
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="UI 线程共享引用">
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
          label="核对 Worklet 引用与释放"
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
