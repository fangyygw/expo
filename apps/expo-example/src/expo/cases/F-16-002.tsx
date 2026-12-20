import { EventEmitter, SharedObject } from 'expo';
import { StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { StepLog, useStepLog } from '../StepLog';

type CounterEvents = { change: (value: number) => void };

class DemoCounter extends SharedObject<CounterEvents> {
  value = 0;
  increment() {
    this.value += 1;
    this.emit('change', this.value);
  }
}

const expected =
  'SharedObject 子类继承 EventEmitter；increment 触发 change 事件 1、2；release() 可重复调用且不抛错。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const steps = useStepLog();

  async function verify() {
    steps.reset();
    assertResult(typeof SharedObject === 'function', 'expo 未导出 SharedObject 构造函数。');
    const counter = new DemoCounter();
    const isEmitter = counter instanceof EventEmitter;
    steps.log(`new DemoCounter() → instanceof SharedObject=${counter instanceof SharedObject} · EventEmitter=${isEmitter}`);
    assertResult(counter instanceof SharedObject, 'DemoCounter 不是 SharedObject 实例。');
    assertResult(typeof counter.release === 'function', 'SharedObject 缺少 release()。');

    const values: number[] = [];
    const sub = counter.addListener('change', (value) => values.push(value));
    counter.increment();
    counter.increment();
    sub.remove();
    steps.log(`increment() ×2 → change 事件 [${values.join(',')}]`);
    assertResult(values.join(',') === '1,2', `change 事件为 [${values.join(',')}]，预期 [1,2]。`);

    counter.release();
    counter.release();
    steps.log('release() ×2 → 未抛错');
    assertResult(counter.listenerCount('change') === 0, '释放后仍有 change 监听器。');
    return `事件 [${values.join(',')}] · release() 两次未抛错`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'使用 Demo 内置的纯 JS SharedObject 子类。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「核对 SharedObject 重导出」。'}</Text>
          <Text style={styles.text}>{'2. 按步骤日志核对继承关系、事件和释放，再看 Result。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'SharedObject 重导出'}>
        <ActionButton
          label={'核对 SharedObject 重导出'}
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
        <StepLog lines={steps.lines} />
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
