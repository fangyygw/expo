import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { EventEmitter } from 'expo-modules-core';
import { assertResult } from '../../validation/publicTypes';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';

const expected = '第一次移除不触发停止，最后一次触发一回 tick。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [log, setLog] = useState<string[]>([]);

  async function verify() {
    const events: string[] = [];
    class Fixture extends EventEmitter<{ tick: () => void }> {
      override stopObserving(event: 'tick') {
        events.push(event);
      }
    }
    const source = new Fixture();
    const first = source.addListener('tick', () => {});
    const second = source.addListener('tick', () => {});
    first.remove();
    const before = events.length;
    second.remove();
    const entries = [
      `1. 移除首个监听后 stopObserving 次数 -> ${before}`,
      `2. 移除最后监听后 stopObserving 记录 -> [${events.join(', ')}]`,
    ];
    setLog(entries);
    assertResult(
      before === 0 && events.join(',') === 'tick',
      '最后一次移除未触发唯一的停止观察事件'
    );
    return entries.join('\n');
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
          <Text style={styles.text}>1. 点击「检查最后一个订阅关闭观察」。</Text>
          <Text style={styles.text}>2. 查看交互测试步骤日志与 Result 判定。</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="检查最后一个订阅关闭观察">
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
          label="检查最后一个订阅关闭观察"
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
