import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { requireOptionalNativeModule, SharedObject } from 'expo-modules-core';
import { assertResult } from '../../validation/publicTypes';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';

const expected =
  'SharedObject 与 globalThis.expo.SharedObject 一致，事件订阅/派发/移除/观察生命周期及 release() 幂等调用均正常。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [log, setLog] = useState<string[]>([]);

  async function verify() {
    const started: string[] = [];
    const stopped: string[] = [];
    const values: number[] = [];
    let releasedCount = 0;

    class DemoSharedObject extends SharedObject<{ changed: (n: number) => void }> {
      override startObserving(event: 'changed') {
        started.push(event);
      }
      override stopObserving(event: 'changed') {
        stopped.push(event);
      }
      override release() {
        releasedCount += 1;
        super.release();
      }
    }

    const obj = new DemoSharedObject();
    const listener = (n: number) => values.push(n);
    obj.addListener('changed', listener);
    obj.emit('changed', 10);
    const countOne = obj.listenerCount('changed');
    obj.removeListener('changed', listener);
    const countZero = obj.listenerCount('changed');
    obj.addListener('changed', () => {});
    obj.removeAllListeners('changed');
    obj.release();
    obj.release();

    const entries = [
      `1. SharedObject === globalThis.expo.SharedObject: ${String(SharedObject === globalThis.expo.SharedObject)}`,
      `2. emit('changed', 10) -> [${values.join(', ')}]`,
      `3. listenerCount: ${countOne} -> ${countZero} -> ${obj.listenerCount('changed')}`,
      `4. start/stopObserving: [${started.join(', ')}] / [${stopped.join(', ')}]`,
      `5. 连续两次 release() 调用计数 -> ${releasedCount}`,
    ];

    type ProbeCounterInstance = InstanceType<
      typeof SharedObject<{ ping: (payload: number) => void }>
    > & {
      count: number;
      readonly tag: string;
      increment(delta?: number): number;
      incrementAsync(delta?: number): Promise<number>;
      clone(): ProbeCounterInstance;
      emitPing(payload: number): void;
      toJSON(): Record<string, unknown>;
      release(): void;
      addListener(
        eventName: 'ping',
        listener: (payload: number) => void
      ): { remove(): void };
    };
    type ProbeContracts = {
      probeDynamicProp?: string;
      resetProbeStats?: () => void;
      getProbeStats?: () => { started: number; stopped: number; released: number };
      ProbeCounter?: {
        new (initialCount?: number): ProbeCounterInstance;
        fromDouble(value: number): ProbeCounterInstance;
      };
    };
    const probe = requireOptionalNativeModule<ProbeContracts>('ExpoExampleContracts');
    if (
      probe?.ProbeCounter &&
      typeof probe.resetProbeStats === 'function' &&
      typeof probe.getProbeStats === 'function'
    ) {
      probe.resetProbeStats();
      assertResult(probe.probeDynamicProp === 'initial', `模块 Property 初值异常：${String(probe.probeDynamicProp)}`);
      probe.probeDynamicProp = 'updated';
      assertResult(probe.probeDynamicProp === 'updated', `模块 Property 赋值异常：${String(probe.probeDynamicProp)}`);

      const counter = new probe.ProbeCounter(5);
      const cloned = counter.clone();
      const doubled = probe.ProbeCounter.fromDouble(7);
      try {
        assertResult(counter instanceof SharedObject, 'ProbeCounter 未继承 SharedObject');
        assertResult(cloned instanceof SharedObject && cloned instanceof probe.ProbeCounter, 'clone 返回值未继承 ProbeCounter');
        assertResult(doubled instanceof SharedObject && doubled instanceof probe.ProbeCounter && doubled.count === 14, 'StaticFunction fromDouble 异常');
        assertResult(counter.count === 5 && counter.tag === 'probe-counter', 'ProbeCounter Property 读值异常');
        counter.count = 8;
        assertResult(counter.count === 8, 'ProbeCounter Property 写值异常');
        assertResult(counter.increment(2) === 10, 'ProbeCounter Function increment 异常');
        assertResult((await counter.incrementAsync(3)) === 13, 'ProbeCounter AsyncFunction incrementAsync 异常');
        const json = counter.toJSON();
        assertResult(json.count === 13 && json.tag === 'probe-counter', `ProbeCounter toJSON 异常：${JSON.stringify(json)}`);

        const received = await new Promise<number>((resolve, reject) => {
          const timer = setTimeout(() => reject(new Error('ProbeCounter emitPing 超时')), 2000);
          const sub = counter.addListener('ping', (payload: number) => {
            clearTimeout(timer);
            sub.remove();
            resolve(payload);
          });
          counter.emitPing(99);
        });
        assertResult(received === 99, `ProbeCounter emitPing 载荷异常：${String(received)}`);
      } finally {
        cloned.release();
        doubled.release();
        counter.release();
      }
      let releasedErrCode = '';
      try {
        void counter.count;
      } catch (err) {
        releasedErrCode = String((err as { code?: unknown }).code ?? '');
      }
      assertResult(
        releasedErrCode === 'ERR_SHARED_OBJECT_RELEASED',
        `释放后访问应抛 ERR_SHARED_OBJECT_RELEASED，实际：${releasedErrCode}`
      );
      let stats = probe.getProbeStats();
      const deadline = Date.now() + 1500;
      while (stats.released < 3 && Date.now() < deadline) {
        await new Promise((resolve) => setTimeout(resolve, 25));
        stats = probe.getProbeStats();
      }
      assertResult(
        stats.started === 1 && stats.stopped === 1 && stats.released === 3,
        `ProbeStats 异常：${JSON.stringify(stats)}`
      );
      entries.push(
        `6. 原生 Class(ProbeCounter) + Module Property + emitPing(99) + release(3) PASS`
      );
    } else {
      entries.push('6. 原生 Class(ProbeCounter): 宿主未注册探针，跳过');
    }

    setLog(entries);
    assertResult(SharedObject === globalThis.expo.SharedObject, 'SharedObject 导出与全局引用不一致');
    assertResult(
      values.join(',') === '10' &&
        countOne === 1 &&
        countZero === 0 &&
        obj.listenerCount('changed') === 0,
      'SharedObject 事件行为异常'
    );
    assertResult(
      started.join(',') === 'changed,changed' && stopped.join(',') === 'changed,changed',
      'SharedObject 观察回调异常'
    );
    assertResult(releasedCount === 2, 'SharedObject.release() 未正常执行');
    return entries.join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>直接使用导出的 SharedObject 基类创建内存子类实例，无需系统权限。</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>1. 点击「验证 SharedObject 事件与释放」。</Text>
          <Text style={styles.text}>2. 查看事件投递、监听计数、观察回调与 release() 调用结果。</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="SharedObject 事件与 release()">
        <DataRow label="已执行步骤" value={log.length > 0 ? `${log.length} 步` : '未执行'} />
        {log.length > 0 ? (
          <View style={styles.logBox}>
            {log.map((line, index) => (
              <Text key={`${index}-${line}`} selectable style={styles.logText}>
                {line}
              </Text>
            ))}
          </View>
        ) : null}
        <ActionButton
          label="验证 SharedObject 事件与释放"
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
  logBox: {
    backgroundColor: palette.surfaceRaised,
    borderColor: palette.line,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 4,
    padding: 10,
  },
  logText: { color: palette.text, fontFamily: 'monospace', fontSize: 11, lineHeight: 16 },
});
