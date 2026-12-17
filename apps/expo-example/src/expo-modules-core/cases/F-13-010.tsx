import { createSnapshotFriendlyRef } from 'expo-modules-core';
import { useLayoutEffect, useState, type ComponentRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

type Views = ComponentRef<typeof View>;
type Step = 'initial' | 'mounted' | 'unmounted';

const expected = '初始引用为 null，挂载后有视图实例，卸载后恢复 null。';

export default function TestCase() {
  const [ref] = useState(() => createSnapshotFriendlyRef<Views>());
  const [step, setStep] = useState<Step>('initial');
  const [observed, setObserved] = useState<Partial<Record<Step, boolean>>>({});
  const { state, run } = useCaseResult();

  useLayoutEffect(() => {
    const hasView = ref.current != null;
    setObserved((previous) => ({ ...previous, [step]: hasView }));
  }, [step, ref]);

  async function verify() {
    assertResult(
      observed.initial === false && observed.mounted === true && observed.unmounted === false,
      '引用生命周期与预期不一致。'
    );
    return 'null → 视图实例 → null';
  }

  function describe(value: boolean | undefined) {
    return value === undefined ? '等待操作' : value ? '视图实例' : 'null';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>打开用例后，页面会创建一个尚未绑定视图的引用。</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>1. 确认「初始引用」为 null，再点击「挂载视图」。</Text>
          <Text style={styles.text}>2. 查看「挂载后引用」，点击「卸载视图」并查看「卸载后引用」。</Text>
          <Text style={styles.text}>3. 点击「核对引用」，查看执行结果。重新打开页面可重试。</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{expected} 三项一致时显示 PASS。</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="检查 React 视图引用">
        <DataRow label="初始引用" value={describe(observed.initial)} />
        <ActionButton label="挂载视图" disabled={step !== 'initial'} onPress={() => setStep('mounted')} />
        {step === 'mounted' && <View ref={ref} collapsable={false}><Text>测试视图</Text></View>}
        <DataRow label="挂载后引用" value={describe(observed.mounted)} />
        <ActionButton label="卸载视图" disabled={step !== 'mounted'} onPress={() => setStep('unmounted')} />
        <DataRow label="卸载后引用" value={describe(observed.unmounted)} />
        <ActionButton
          label="核对引用"
          disabled={observed.unmounted === undefined || state.phase === 'running'}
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
