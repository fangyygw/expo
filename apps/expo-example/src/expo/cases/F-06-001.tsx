import { NativeModule } from 'expo';
import { StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { StepLog, useStepLog } from '../StepLog';

type DemoEvents = { ping: (value: number) => void };

class DemoNativeModule extends NativeModule<DemoEvents> {
  greet(name: string) {
    return `hello ${name}`;
  }
}

const expected =
  'NativeModule 子类可实例化并调用自定义方法；addListener/emit/listenerCount/removeAllListeners 行为正确。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const steps = useStepLog();

  async function verify() {
    steps.reset();
    assertResult(typeof NativeModule === 'function', 'expo 未导出 NativeModule 构造函数。');
    const module = new DemoNativeModule();
    steps.log(`new DemoNativeModule() → ${module instanceof NativeModule ? 'instanceof NativeModule' : '非实例'}`);
    assertResult(module instanceof NativeModule, 'DemoNativeModule 实例不是 NativeModule。');
    const greeting = module.greet('expo');
    assertResult(greeting === 'hello expo', `greet() 返回 ${greeting}`);
    steps.log(`greet('expo') → ${greeting}`);

    const received: number[] = [];
    const sub = module.addListener('ping', (value) => received.push(value));
    module.emit('ping', 42);
    steps.log(`addListener + emit('ping', 42) → 收到 [${received.join(',')}]，listenerCount=${module.listenerCount('ping')}`);
    assertResult(received.join(',') === '42', `监听器收到 [${received.join(',')}]，预期 [42]。`);
    assertResult(module.listenerCount('ping') === 1, '注册后 listenerCount 应为 1。');
    sub.remove();
    module.addListener('ping', () => {});
    module.removeAllListeners('ping');
    const remaining = module.listenerCount('ping');
    steps.log(`remove() + removeAllListeners('ping') → listenerCount=${remaining}`);
    assertResult(remaining === 0, `清理后 listenerCount=${remaining}，预期 0。`);
    return `greet=${greeting} · 事件=42 · 清理后监听数 ${remaining}`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'使用 Demo 内置的 NativeModule 子类，不依赖原生模块注册。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「核对 NativeModule 重导出」。'}</Text>
          <Text style={styles.text}>{'2. 按步骤日志核对实例化、方法调用和事件收发，再看 Result。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'NativeModule 重导出'}>
        <ActionButton
          label={'核对 NativeModule 重导出'}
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
