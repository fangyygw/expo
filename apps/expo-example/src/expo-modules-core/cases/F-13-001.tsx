import { StyleSheet, Text, View } from 'react-native';
import { requireNativeModule } from 'expo-modules-core';
import { assertResult } from '../../validation/publicTypes';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
const expected = '已注册模块可取得，缺失模块调用抛出异常。';
export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const module = requireNativeModule<object>('ExpoApplication');
    let rejected = false;
    try {
      requireNativeModule('ExpoExampleMissingRuntimeAudit');
    } catch {
      rejected = true;
    }
    assertResult(
      typeof module === 'object' && module !== null && rejected,
      '已注册模块或不存在模块的行为异常'
    );
    return 'ExpoApplication：已找到\n未知模块：已拒绝';
  }
  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'使用内置 Demo 样本。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「取得已注册原生模块」。'}</Text>
          <Text style={styles.text}>{'2. 对照 Result 中的返回值或事件与下方预期。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'取得已注册原生模块'}>
        <ActionButton
          label={'取得已注册原生模块'}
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
});
