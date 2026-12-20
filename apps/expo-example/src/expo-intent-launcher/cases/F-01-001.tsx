import { requireOptionalNativeModule } from 'expo-modules-core';
import { Platform, Text } from 'react-native';
import { assertResult } from '../../validation/publicTypes';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

const expected = 'Android / HarmonyOS 宿主提供 startActivity、openApplication 和 getApplicationIcon。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  function verify() {
    if (String(Platform.OS) !== 'harmony' && Platform.OS !== 'android')
      throw new CaseConditionError('此检查只适用于 Android / HarmonyOS。');
    const bridge = requireOptionalNativeModule<Record<string, unknown>>('ExpoIntentLauncher');
    const names = ['startActivity', 'openApplication', 'getApplicationIcon'];
    const missing = names.filter((name) => typeof bridge?.[name] !== 'function');
    assertResult(missing.length === 0, `未注册的方法：${missing.join('、')}`);
    return names.join('、');
  }
  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'使用 Android 或鸿蒙版 Demo。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「检查跳转接口」。'}</Text>
        <Text>{'2. 核对执行结果列出的三个方法。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'检查 Android / 鸿蒙跳转接口'}>
        <ActionButton
          label={'检查跳转接口'}
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={expected} />
      </Panel>
    </>
  );
}
