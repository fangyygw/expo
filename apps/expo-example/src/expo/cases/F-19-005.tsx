import { StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { StepLog, useStepLog } from '../StepLog';
import { waitForDemoSignal } from '../waitForDemoSignal';

const expected =
  'AbortSignal.timeout(200) 约 200ms 后以 TimeoutError 中止；AbortSignal.any 跟随首个中止的信号；AbortSignal.abort() 若宿主提供则立即处于中止态。';

type AbortSignalStatics = typeof AbortSignal & {
  abort?: (reason?: unknown) => AbortSignal;
  timeout?: (ms: number) => AbortSignal;
  any?: (signals: Iterable<AbortSignal>) => AbortSignal;
};

function reasonName(signal: AbortSignal): string {
  const reason = (signal as AbortSignal & { reason?: unknown }).reason;
  if (reason instanceof Error) return reason.name;
  return reason === undefined ? '(无 reason)' : String(reason);
}

export default function TestCase() {
  const { state, run } = useCaseResult();
  const steps = useStepLog();

  async function verify() {
    steps.reset();
    const statics = AbortSignal as AbortSignalStatics;

    if (typeof statics.abort === 'function') {
      const aborted = statics.abort();
      steps.log(`AbortSignal.abort() → aborted=${aborted.aborted} reason=${reasonName(aborted)}`);
      assertResult(aborted.aborted, 'AbortSignal.abort() 返回的信号应已中止。');
    } else {
      steps.log('AbortSignal.abort 未由宿主（RN abort-controller）提供，记录后跳过该子项');
    }

    assertResult(typeof statics.timeout === 'function', 'AbortSignal.timeout 未安装。');
    const startedAt = Date.now();
    const timed = statics.timeout!(200);
    assertResult(!timed.aborted, 'timeout 信号不应立即中止。');
    let timeoutEvents = 0;
    timed.addEventListener('abort', () => {
      timeoutEvents += 1;
    });
    await waitForDemoSignal(() => timed.aborted, 'AbortSignal.timeout(200) 2 秒内未中止。');
    const elapsed = Date.now() - startedAt;
    steps.log(`AbortSignal.timeout(200) → ${elapsed}ms 后中止 · reason=${reasonName(timed)} · abort 事件 ${timeoutEvents} 次`);
    assertResult(elapsed >= 150, `timeout 过早触发（${elapsed}ms）。`);
    assertResult(reasonName(timed) === 'TimeoutError', `timeout reason=${reasonName(timed)}，预期 TimeoutError。`);
    assertResult(timeoutEvents === 1, `abort 事件触发 ${timeoutEvents} 次，预期 1。`);

    assertResult(typeof statics.any === 'function', 'AbortSignal.any 未安装。');
    const first = new AbortController();
    const second = new AbortController();
    const combined = statics.any!([first.signal, second.signal]);
    assertResult(!combined.aborted, 'any() 组合信号不应立即中止。');
    second.abort();
    steps.log(`AbortSignal.any([a, b]) + b.abort() → aborted=${combined.aborted}`);
    assertResult(combined.aborted, 'b 中止后 any() 组合信号未中止。');
    first.abort();
    const already = statics.any!([first.signal]);
    steps.log(`AbortSignal.any([已中止]) → 立即 aborted=${already.aborted}`);
    assertResult(already.aborted, '包含已中止信号的 any() 应立即中止。');

    let typeError = false;
    try {
      statics.any!([{} as AbortSignal]);
    } catch (error) {
      typeError = error instanceof TypeError;
    }
    steps.log(`AbortSignal.any([非信号]) → ${typeError ? 'TypeError' : '未抛 TypeError'}`);
    assertResult(typeError, 'any() 传入非 AbortSignal 应抛 TypeError。');
    return `timeout ${elapsed}ms/TimeoutError · any 跟随中止 · abort ${typeof statics.abort === 'function' ? '可用' : '宿主未提供'}`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'expo 已为全局 AbortSignal 安装 timeout / any 补丁。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「核对 AbortSignal 静态方法」。'}</Text>
          <Text style={styles.text}>{'2. 等待约 200ms 定时中止，逐条核对步骤日志，再看 Result。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'AbortSignal.abort / timeout / any'}>
        <ActionButton
          label={'核对 AbortSignal 静态方法'}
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
