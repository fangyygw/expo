import { SharedObject, SharedRef } from 'expo';
import { StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { StepLog, useStepLog } from '../StepLog';

class DemoRef extends SharedRef<'demo'> {
  label = 'demo-ref';
}

const expected =
  'SharedRef 子类同时是 SharedObject；nativeRefType 默认值为 unknown；release() 可重复调用且不抛错。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const steps = useStepLog();

  async function verify() {
    steps.reset();
    assertResult(typeof SharedRef === 'function', 'expo 未导出 SharedRef 构造函数。');
    const ref = new DemoRef();
    steps.log(`new DemoRef() → instanceof SharedRef=${ref instanceof SharedRef} · SharedObject=${ref instanceof SharedObject}`);
    assertResult(ref instanceof SharedRef && ref instanceof SharedObject, 'DemoRef 继承关系异常。');
    steps.log(`nativeRefType → ${String(ref.nativeRefType)} · label → ${ref.label}`);
    assertResult(ref.nativeRefType === 'unknown', `nativeRefType=${String(ref.nativeRefType)}，预期 unknown。`);
    ref.release();
    ref.release();
    steps.log('release() ×2 → 未抛错');
    return `nativeRefType=${String(ref.nativeRefType)} · release() 两次未抛错`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'使用 Demo 内置的纯 JS SharedRef 子类，不绑定原生对象。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「核对 SharedRef 重导出」。'}</Text>
          <Text style={styles.text}>{'2. 按步骤日志核对继承关系、nativeRefType 与释放，再看 Result。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'SharedRef 重导出'}>
        <ActionButton
          label={'核对 SharedRef 重导出'}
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
