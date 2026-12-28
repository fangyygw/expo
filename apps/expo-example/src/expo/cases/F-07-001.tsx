import { IS_DOM } from 'expo/dom';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { StepLog, useStepLog } from '../StepLog';

const expected = '在原生宿主（非 DOM 组件）中 IS_DOM 为布尔值 false。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const steps = useStepLog();

  async function verify() {
    steps.reset();
    steps.log(`Platform.OS → ${String(Platform.OS)}`);
    steps.log(`typeof IS_DOM → ${typeof IS_DOM}`);
    assertResult(typeof IS_DOM === 'boolean', `IS_DOM 类型为 ${typeof IS_DOM}，预期 boolean。`);
    steps.log(`IS_DOM → ${String(IS_DOM)}`);
    assertResult(IS_DOM === false, 'Demo 页面不是 DOM 组件，IS_DOM 应为 false。');
    return `IS_DOM=${String(IS_DOM)}`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'在 Demo 的原生页面打开本用例（不在 "use dom" 组件内）。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 查看下方 IS_DOM 预览值。'}</Text>
          <Text style={styles.text}>{'2. 点击「读取 IS_DOM」，核对步骤日志与 Result。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'expo/dom IS_DOM'}>
        <DataRow label="IS_DOM" value={String(IS_DOM)} />
        <ActionButton
          label={'读取 IS_DOM'}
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
