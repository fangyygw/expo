import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { EventEmitter } from 'expo-modules-core';
import { assertResult } from '../../validation/publicTypes';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';

const expected = '监听数依次为 0、1、2、1、0。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [log, setLog] = useState<string[]>([]);

  async function verify() {
    const emitter = new EventEmitter<{ tick: (value: number) => void; other: () => void }>();
    const counts = [emitter.listenerCount('tick')];
    const a = emitter.addListener('tick', () => {});
    counts.push(emitter.listenerCount('tick'));
    const b = emitter.addListener('tick', () => {});
    counts.push(emitter.listenerCount('tick'));
    a.remove();
    counts.push(emitter.listenerCount('tick'));
    b.remove();
    counts.push(emitter.listenerCount('tick'));
    const entries = [
      `1. 初始 -> ${counts[0]}`,
      `2. 注册 A -> ${counts[1]}`,
      `3. 注册 B -> ${counts[2]}`,
      `4. 移除 A -> ${counts[3]}`,
      `5. 移除 B -> ${counts[4]}`,
    ];
    setLog(entries);
    assertResult(counts.join(',') === '0,1,2,1,0', '监听器数量不符');
    return entries.join('\n');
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
          <Text style={styles.text}>1. 点击「查询事件监听次数」。</Text>
          <Text style={styles.text}>2. 查看交互测试步骤日志与 Result 判定。</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="查询事件监听次数">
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
          label="查询事件监听次数"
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
