import { StyleSheet, Text, View } from 'react-native';
import { EventEmitter } from 'expo-modules-core';
import { assertResult } from '../../validation/publicTypes';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
const expected = '第一次移除不触发停止，最后一次触发一回 tick。';
export default function TestCase() {
  const { state, run } = useCaseResult();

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
    assertResult(
      before === 0 && events.join(',') === 'tick',
      '最后一次移除未触发唯一的停止观察事件'
    );
    return '第一次移除：' + before + '\n最后一次移除：' + events.join(',');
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
          <Text style={styles.text}>{'1. 点击「检查最后一个订阅关闭观察」。'}</Text>
          <Text style={styles.text}>{'2. 对照 Result 中的返回值或事件与下方预期。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'检查最后一个订阅关闭观察'}>
        <ActionButton
          label={'检查最后一个订阅关闭观察'}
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
