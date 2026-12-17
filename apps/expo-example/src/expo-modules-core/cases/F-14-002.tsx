import { StyleSheet, Text, View } from 'react-native';
import { EventEmitter } from 'expo-modules-core';
import { assertResult } from '../../validation/publicTypes';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
const expected = '按注册顺序即时记录 7 和 14。';
export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const emitter = new EventEmitter<{ tick: (value: number) => void; other: () => void }>();
    const values: number[] = [];
    const a = emitter.addListener('tick', (value) => values.push(value));
    const b = emitter.addListener('tick', (value) => values.push(value * 2));
    try {
      emitter.emit('tick', 7);
      assertResult(values.join(',') === '7,14', '事件没有按顺序同步送达');
      return values.join(', ');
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
          <Text style={styles.text}>{'使用真机与 Demo 内置样例。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「单独投递事件」。'}</Text>
          <Text style={styles.text}>{'2. 对照 Result 中的返回值或事件与下方预期。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'单独投递事件'}>
        <ActionButton
          label={'单独投递事件'}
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
