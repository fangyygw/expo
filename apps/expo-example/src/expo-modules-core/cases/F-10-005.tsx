import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { EventEmitter } from 'expo-modules-core';
import { assertResult } from '../../validation/publicTypes';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';

const expected = 'tick 的监听数和触发数为 0，other 仍收到一次。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [log, setLog] = useState<string[]>([]);

  async function verify() {
    const emitter = new EventEmitter<{ tick: (value: number) => void; other: () => void }>();
    let tick = 0;
    let other = 0;
    const a = emitter.addListener('tick', () => {
      tick++;
    });
    const b = emitter.addListener('tick', () => {
      tick++;
    });
    const c = emitter.addListener('other', () => {
      other++;
    });
    try {
      emitter.removeAllListeners('tick');
      emitter.emit('tick', 1);
      emitter.emit('other');
      const entries = [
        `1. removeAllListeners('tick') 后 listenerCount('tick') -> ${emitter.listenerCount('tick')}`,
        `2. emit('tick', 1) -> tick=${tick}`,
        `3. emit('other') -> other=${other}`,
      ];
      setLog(entries);
      assertResult(
        tick === 0 && other === 1 && emitter.listenerCount('tick') === 0,
        '事件清理范围不符'
      );
      return entries.join('\n');
    } finally {
      a.remove();
      b.remove();
      c.remove();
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
          <Text style={styles.text}>1. 点击「移除指定事件的全部监听」。</Text>
          <Text style={styles.text}>2. 查看交互测试步骤日志与 Result 判定。</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="移除指定事件的全部监听">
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
          label="移除指定事件的全部监听"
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
