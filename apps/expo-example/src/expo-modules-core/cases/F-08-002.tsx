import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SharedObject, useReleasingSharedObjectWithLifecycle } from 'expo-modules-core';
import { assertResult } from '../../validation/publicTypes';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';

type LifecycleStats = {
  created: number;
  updated: number;
  released: number;
  updateLogs: string[];
  releasedIds: number[];
  inFlight: boolean;
  updateStartedForC: boolean;
  updateSettledForC: boolean;
  releasedWhileInFlight: boolean;
  settledBeforeSecondRelease: boolean;
};

class LifecycleObject extends SharedObject {
  readonly id: number;

  constructor(id: number) {
    super();
    this.id = id;
  }
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitUntil(predicate: () => boolean, timeoutMs: number, message: string) {
  const deadline = Date.now() + timeoutMs;
  while (!predicate()) {
    if (Date.now() > deadline) {
      throw new Error(message);
    }
    await wait(15);
  }
}

function LifecycleProbe({
  groupKey,
  value,
  stats,
}: {
  groupKey: number;
  value: string;
  stats: React.MutableRefObject<LifecycleStats>;
}) {
  const obj = useReleasingSharedObjectWithLifecycle<LifecycleObject>(
    {
      factory: () => {
        const id = stats.current.created + 1;
        stats.current.created = id;
        return new LifecycleObject(id);
      },
      shouldRecreate: (_current, context) =>
        context.dependencies[0] !== context.previousDependencies[0],
      update: async (current, context) => {
        const nextValue = String(context.dependencies[1]);
        const prevValue = String(context.previousDependencies[1]);
        stats.current.inFlight = true;
        if (nextValue === 'c') {
          stats.current.updateStartedForC = true;
        }
        await wait(80);
        stats.current.updated += 1;
        stats.current.updateLogs.push(`#${current.id}:${prevValue}->${nextValue}`);
        if (nextValue === 'c') {
          stats.current.updateSettledForC = true;
        }
        stats.current.inFlight = false;
      },
      release: (current) => {
        if (stats.current.inFlight) {
          stats.current.releasedWhileInFlight = true;
        }
        if (current.id === 2 && stats.current.updateSettledForC) {
          stats.current.settledBeforeSecondRelease = true;
        }
        stats.current.released += 1;
        stats.current.releasedIds.push(current.id);
        current.release();
      },
    },
    [groupKey, value]
  );

  return (
    <View style={styles.probe}>
      <Text style={styles.probeText}>
        {`LifecycleProbe · key=${groupKey} · value=${value} · object.id=${obj.id}`}
      </Text>
    </View>
  );
}

const expected =
  'shouldRecreate=false 复用对象并异步执行 update()；shouldRecreate=true 重建并释放旧对象；异步 update 进行中卸载时延后至 update 完成后释放。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [mounted, setMounted] = useState(false);
  const [groupKey, setGroupKey] = useState(1);
  const [value, setValue] = useState('a');
  const [log, setLog] = useState<string[]>([]);
  const [summary, setSummary] = useState('未执行');
  const statsRef = useRef<LifecycleStats>({
    created: 0,
    updated: 0,
    released: 0,
    updateLogs: [],
    releasedIds: [],
    inFlight: false,
    updateStartedForC: false,
    updateSettledForC: false,
    releasedWhileInFlight: false,
    settledBeforeSecondRelease: false,
  });

  async function verify() {
    statsRef.current = {
      created: 0,
      updated: 0,
      released: 0,
      updateLogs: [],
      releasedIds: [],
      inFlight: false,
      updateStartedForC: false,
      updateSettledForC: false,
      releasedWhileInFlight: false,
      settledBeforeSecondRelease: false,
    };
    const entries: string[] = [];

    // 1. 挂载
    setGroupKey(1);
    setValue('a');
    setMounted(true);
    await waitUntil(() => statsRef.current.created === 1, 1000, '挂载时未创建对象 #1');
    entries.push(`1. 挂载(1, 'a') -> created=1, released=${statsRef.current.released}`);

    // 2. shouldRecreate: false + 异步 update()
    setValue('b');
    await waitUntil(() => statsRef.current.updated === 1, 1500, '异步 update(a->b) 未完成');
    entries.push(
      `2. 更新(1, 'b') 复用对象 -> created=${statsRef.current.created}, updated=${statsRef.current.updated}, released=${statsRef.current.released}, logs=[${statsRef.current.updateLogs.join(',')}]`
    );

    // 3. shouldRecreate: true 重建对象并释放旧对象
    setGroupKey(2);
    await waitUntil(
      () => statsRef.current.created === 2 && statsRef.current.released === 1,
      1000,
      '重建阶段未释放对象 #1'
    );
    entries.push(
      `3. 重建(2, 'b') -> created=${statsRef.current.created}, released=${statsRef.current.released}, releasedIds=[${statsRef.current.releasedIds.join(',')}]`
    );

    // 4. 在异步 update 进行中立即卸载，验证延后释放
    setValue('c');
    await waitUntil(() => statsRef.current.updateStartedForC, 1000, '异步 update(b->c) 未启动');
    setMounted(false);
    await waitUntil(() => statsRef.current.released === 2, 1500, '卸载后对象 #2 未释放');
    const finalStats = statsRef.current;
    entries.push(
      `4. update(b->c) 进行中卸载 -> updated=${finalStats.updated}, released=${finalStats.released}, releasedWhileInFlight=${String(finalStats.releasedWhileInFlight)}, settledBeforeRelease=${String(finalStats.settledBeforeSecondRelease)}`
    );

    setLog(entries);
    setSummary(
      `created=${finalStats.created}, updated=${finalStats.updated}, released=${finalStats.released}`
    );

    assertResult(finalStats.created === 2, `期望创建 2 个对象，实际 ${finalStats.created}`);
    assertResult(
      finalStats.updated === 2 && finalStats.updateLogs.join(',') === '#1:a->b,#2:b->c',
      `异步 update 日志异常：${finalStats.updateLogs.join(',')}`
    );
    assertResult(
      finalStats.released === 2 && finalStats.releasedIds.join(',') === '1,2',
      `释放顺序或次数异常：${finalStats.releasedIds.join(',')}`
    );
    assertResult(
      !finalStats.releasedWhileInFlight && finalStats.settledBeforeSecondRelease,
      '异步 update 未完成前即触发了 release'
    );
    return entries.join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>使用页面内子组件驱动完整生命周期回调，无系统权限依赖。</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>1. 点击「执行完整 Lifecycle 测试」。</Text>
          <Text style={styles.text}>
            2. 依次验证挂载、shouldRecreate=false 异步更新、shouldRecreate=true 重建及在途卸载延后释放。
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="useReleasingSharedObjectWithLifecycle">
        {mounted ? <LifecycleProbe groupKey={groupKey} value={value} stats={statsRef} /> : null}
        <DataRow label="最近统计" value={summary} />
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
          label="执行完整 Lifecycle 测试"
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
  probe: {
    backgroundColor: palette.signalSoft,
    borderColor: palette.line,
    borderRadius: 8,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 10,
  },
  probeText: { color: palette.text, fontFamily: 'monospace', fontSize: 11 },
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
