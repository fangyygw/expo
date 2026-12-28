import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SharedObject, useReleasingSharedObject } from 'expo-modules-core';
import { assertResult } from '../../validation/publicTypes';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';

type Stats = {
  created: number;
  released: number;
  createdIds: number[];
  releasedIds: number[];
  activeId: number | null;
};

class TrackedSharedObject extends SharedObject {
  readonly id: number;
  readonly dep: number;
  private onRelease: (id: number) => void;

  constructor(id: number, dep: number, onRelease: (id: number) => void) {
    super();
    this.id = id;
    this.dep = dep;
    this.onRelease = onRelease;
  }

  override release() {
    this.onRelease(this.id);
    super.release();
  }
}

function Probe({ dep, stats }: { dep: number; stats: React.MutableRefObject<Stats> }) {
  const object = useReleasingSharedObject(() => {
    const id = stats.current.created + 1;
    stats.current.created = id;
    stats.current.createdIds.push(id);
    stats.current.activeId = id;
    return new TrackedSharedObject(id, dep, (releasedId) => {
      stats.current.released += 1;
      stats.current.releasedIds.push(releasedId);
      if (stats.current.activeId === releasedId) {
        stats.current.activeId = null;
      }
    });
  }, [dep]);

  return (
    <View style={styles.probe}>
      <Text style={styles.probeText}>
        {`Probe 已挂载 · dep=${dep} · object.id=${object.id}`}
      </Text>
    </View>
  );
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const expected =
  '挂载创建对象 #1（释放 0）；依赖更新创建 #2 并释放 #1；卸载后释放 #2，总创建 2 / 总释放 2。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [mounted, setMounted] = useState(false);
  const [dep, setDep] = useState(1);
  const [log, setLog] = useState<string[]>([]);
  const [summary, setSummary] = useState('未执行');
  const statsRef = useRef<Stats>({
    created: 0,
    released: 0,
    createdIds: [],
    releasedIds: [],
    activeId: null,
  });

  async function verify() {
    statsRef.current = {
      created: 0,
      released: 0,
      createdIds: [],
      releasedIds: [],
      activeId: null,
    };
    const entries: string[] = [];

    const snapshot = (s: Stats): Stats => ({
      ...s,
      createdIds: [...s.createdIds],
      releasedIds: [...s.releasedIds],
    });

    setDep(1);
    setMounted(true);
    await wait(60);
    const afterMount = snapshot(statsRef.current);
    entries.push(
      `1. 挂载(dep=1) -> created=${afterMount.created}, released=${afterMount.released}, activeId=${afterMount.activeId}`
    );

    setDep(2);
    await wait(60);
    const afterUpdate = snapshot(statsRef.current);
    entries.push(
      `2. 依赖更新(dep=2) -> created=${afterUpdate.created}, released=${afterUpdate.released}, releasedIds=[${afterUpdate.releasedIds.join(',')}]`
    );

    setMounted(false);
    await wait(60);
    const afterUnmount = snapshot(statsRef.current);
    entries.push(
      `3. 卸载 -> created=${afterUnmount.created}, released=${afterUnmount.released}, releasedIds=[${afterUnmount.releasedIds.join(',')}]`
    );

    setLog(entries);
    setSummary(`created=${afterUnmount.created}, released=${afterUnmount.released}`);
    assertResult(
      afterMount.created === 1 && afterMount.released === 0 && afterMount.activeId === 1,
      `挂载阶段计数异常：${JSON.stringify(afterMount)}`
    );
    assertResult(
      afterUpdate.created === 2 &&
        afterUpdate.released === 1 &&
        afterUpdate.releasedIds.join(',') === '1',
      `依赖更新阶段计数异常：${JSON.stringify(afterUpdate)}`
    );
    assertResult(
      afterUnmount.created === 2 &&
        afterUnmount.released === 2 &&
        afterUnmount.releasedIds.join(',') === '1,2',
      `卸载阶段计数异常：${JSON.stringify(afterUnmount)}`
    );
    return entries.join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>使用页面内子组件驱动挂载、依赖变更和卸载，无权限依赖。</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>1. 点击「执行生命周期释放测试」。</Text>
          <Text style={styles.text}>2. 页面依次执行挂载、dep 1→2 更新、卸载并核对 release 计数。</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="useReleasingSharedObject 释放计数">
        {mounted ? <Probe dep={dep} stats={statsRef} /> : null}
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
          label="执行生命周期释放测试"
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
