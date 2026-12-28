import { useDOMImperativeHandle, type DOMImperativeFactory } from 'expo/dom';
import { forwardRef, useRef, useState, type Ref } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { StepLog, useStepLog } from '../StepLog';
import { waitForDemoSignal } from '../waitForDemoSignal';

interface DemoHandle extends DOMImperativeFactory {
  ping: (...args: any[]) => string;
  sum: (...args: any[]) => number;
}

const DemoTarget = forwardRef(function DemoTarget(_: object, ref: Ref<DemoHandle>) {
  // expo resolves its own @types/react copy; bridge the identical Ref type explicitly.
  useDOMImperativeHandle<DemoHandle>(
    ref as unknown as Parameters<typeof useDOMImperativeHandle<DemoHandle>>[0],
    () => ({
      ping: () => 'pong',
      sum: (...args: any[]) => Number(args[0]) + Number(args[1]),
    }),
    []
  );
  return <Text style={styles.text}>{'已挂载使用 useDOMImperativeHandle 的组件'}</Text>;
});

const expected = '挂载后 ref.current 暴露 ping() → pong、sum(2, 3) → 5；卸载后 ref.current 为 null。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const steps = useStepLog();
  const [mounted, setMounted] = useState(false);
  const handle = useRef<DemoHandle | null>(null);

  async function verify() {
    steps.reset();
    setMounted(false);
    await waitForDemoSignal(() => handle.current === null, '初始状态 ref 未清空。');
    setMounted(true);
    steps.log('挂载 DemoTarget');
    await waitForDemoSignal(() => handle.current != null, '挂载后 ref.current 仍为空。');
    const keys = Object.keys(handle.current!).sort().join(',');
    steps.log(`ref.current 方法 → ${keys}`);
    const pong = handle.current!.ping();
    const sum = handle.current!.sum(2, 3);
    steps.log(`ping() → ${pong} · sum(2, 3) → ${sum}`);
    assertResult(pong === 'pong' && sum === 5, `ping=${pong} sum=${sum}`);
    setMounted(false);
    await waitForDemoSignal(() => handle.current === null, '卸载后 ref.current 未释放。');
    steps.log('卸载 DemoTarget → ref.current=null');
    return `方法 ${keys} · ping=${pong} · sum=${sum} · 卸载后释放`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'在原生页面中挂载使用 useDOMImperativeHandle 的组件（非 DOM 环境走标准 useImperativeHandle 路径）。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「挂载并调用句柄」。'}</Text>
          <Text style={styles.text}>{'2. 观察预览区挂载提示，核对步骤日志中的方法调用与卸载结果。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'useDOMImperativeHandle'}>
        <View style={styles.preview}>
          {mounted ? <DemoTarget ref={handle} /> : <Text style={styles.text}>{'组件未挂载'}</Text>}
        </View>
        <ActionButton
          label={'挂载并调用句柄'}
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
  preview: { paddingVertical: 6 },
});
