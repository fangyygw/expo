import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { EventEmitter } from 'expo-modules-core';
import { assertResult } from '../../validation/publicTypes';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';

const expected = '两个监听器只触发一次观察开始，事件名为 tick。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [log, setLog] = useState<string[]>([]);

  async function verify() {
    const events: string[] = [];
    class Fixture extends EventEmitter<{ tick: () => void }> {
      override startObserving(event: 'tick') {
        events.push(event);
      }
    }
    const source = new Fixture();
    const first = source.addListener('tick', () => {});
    const afterFirst = events.length;
    const second = source.addListener('tick', () => {});
    try {
      const entries = [
        `1. 注册首个监听后 startObserving 次数 -> ${afterFirst}`,
        `2. 注册第二个监听后 startObserving 记录 -> [${events.join(', ')}]`,
      ];
      setLog(entries);
      assertResult(events.join(',') === 'tick', '首个监听器没有触发唯一的开始观察事件');
      return entries.join('\n');
    } finally {
      first.remove();
      second.remove();
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>仅使用本页创建的 EventEmitter 子类实例。</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>1. 点击「检查首个订阅触发观察」。</Text>
          <Text style={styles.text}>2. 查看交互测试步骤日志与 Result 判定。</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="检查首个订阅触发观察">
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
          label="检查首个订阅触发观察"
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
