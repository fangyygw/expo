import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { EventEmitter } from 'expo-modules-core';
import { assertResult } from '../../validation/publicTypes';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';

const expected = '按注册顺序即时记录 7 和 14。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [log, setLog] = useState<string[]>([]);

  async function verify() {
    const emitter = new EventEmitter<{ tick: (value: number) => void; other: () => void }>();
    const values: number[] = [];
    const a = emitter.addListener('tick', (value) => values.push(value));
    const b = emitter.addListener('tick', (value) => values.push(value * 2));
    try {
      emitter.emit('tick', 7);
      const entries = [
        '1. 依次注册监听器 A(原值) 和 B(×2)',
        `2. emit('tick', 7) 同步回调结果 -> [${values.join(', ')}]`,
      ];
      setLog(entries);
      assertResult(values.join(',') === '7,14', '事件没有按顺序同步送达');
      return entries.join('\n');
    } finally {
      a.remove();
      b.remove();
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>仅使用本页创建的 EventEmitter 内存实例。</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>1. 点击「单独投递事件」。</Text>
          <Text style={styles.text}>2. 查看交互测试步骤日志与 Result 判定。</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="单独投递事件">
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
          label="单独投递事件"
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
