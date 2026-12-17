import { StyleSheet, Text, View } from 'react-native';
import { EventEmitter } from 'expo-modules-core';
import { assertResult } from '../../validation/publicTypes';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
const expected = '监听数依次为 0、1、2、1、0。';
export default function TestCase() {
  const { state, run } = useCaseResult();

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
    assertResult(counts.join(',') === '0,1,2,1,0', '监听器数量不符');
    return counts.join(' → ');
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
          <Text style={styles.text}>{'1. 点击「查询事件监听次数」。'}</Text>
          <Text style={styles.text}>{'2. 对照 Result 中的返回值或事件与下方预期。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'查询事件监听次数'}>
        <ActionButton
          label={'查询事件监听次数'}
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
