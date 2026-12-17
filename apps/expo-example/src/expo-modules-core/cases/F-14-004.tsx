import { StyleSheet, Text, View } from 'react-native';
import { EventEmitter } from 'expo-modules-core';
import { assertResult } from '../../validation/publicTypes';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
const expected = '第一次送达，移除后不再送达，总次数为 1。';
export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const emitter = new EventEmitter<{ tick: (value: number) => void; other: () => void }>();
    let count = 0;
    const listener = () => {
      count++;
    };
    emitter.addListener('tick', listener);
    emitter.emit('tick', 7);
    emitter.removeListener('tick', listener);
    emitter.emit('tick', 8);
    assertResult(count === 1 && emitter.listenerCount('tick') === 0, '移除回调后仍在接收事件');
    return '收到次数：' + count;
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
          <Text style={styles.text}>{'1. 点击「移除指定事件回调」。'}</Text>
          <Text style={styles.text}>{'2. 对照 Result 中的返回值或事件与下方预期。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'移除指定事件回调'}>
        <ActionButton
          label={'移除指定事件回调'}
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
