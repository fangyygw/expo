import { StyleSheet, Text, View } from 'react-native';
import { EventEmitter } from 'expo-modules-core';
import { assertResult } from '../../validation/publicTypes';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
const expected = 'tick 的监听数和触发数为 0，other 仍收到一次。';
export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const emitter = new EventEmitter<{ tick: (value: number) => void; other: () => void }>();
    let tick = 0,
      other = 0;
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
      assertResult(
        tick === 0 && other === 1 && emitter.listenerCount('tick') === 0,
        '事件清理范围不符'
      );
      return 'tick：' + tick + '\nother：' + other;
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
          <Text style={styles.text}>{'使用真机与 Demo 内置样例。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「移除指定事件的全部监听」。'}</Text>
          <Text style={styles.text}>{'2. 对照 Result 中的返回值或事件与下方预期。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'移除指定事件的全部监听'}>
        <ActionButton
          label={'移除指定事件的全部监听'}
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
});
