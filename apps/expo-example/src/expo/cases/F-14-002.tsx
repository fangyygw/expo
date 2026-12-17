import { StyleSheet, Text, View } from 'react-native';
import { EventEmitter, useEventListener } from 'expo';
import { useRef, useState } from 'react';
import { waitForDemoSignal } from '../waitForDemoSignal';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';
const expected = '事件携带的序号与刚发送的值一致。';
export default function TestCase() {
  const { state, run } = useCaseResult();
  const [emitter] = useState(() => new EventEmitter<{ demo: (value: number) => void }>());
  const sequence = useRef(0);
  const recent = useRef(0);
  const [current, setCurrent] = useState(0);
  useEventListener(emitter, 'demo', (value) => {
    recent.current = value;
    setCurrent(value);
  });
  async function verify() {
    const expected = ++sequence.current;
    emitter.emit('demo', expected);
    await waitForDemoSignal(() => recent.current === expected, '未收到预期序号 ' + expected);
    return '事件序号：' + recent.current;
  }
  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'使用内置 Demo 样本。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「核对 Hook 事件监听」。'}</Text>
          <Text style={styles.text}>{'2. 对照 Result 中的返回值或事件与下方预期。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'核对 Hook 事件监听'}>
        <DataRow label="最新事件序号" value={String(current)} />
        <ActionButton
          label={'核对 Hook 事件监听'}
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
