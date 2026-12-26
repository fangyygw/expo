import * as IntentLauncher from 'expo-intent-launcher';
import { requireOptionalNativeModule } from 'expo-modules-core';
import { Platform, Text } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  'ActivityAction 与 ResultCode 枚举值准确；Android / HarmonyOS 注册三个跳转方法且空 action 拒绝 TypeError，iOS 返回 UnavailabilityError。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  async function verify() {
    assertResult(
      IntentLauncher.ActivityAction.SETTINGS === 'android.settings.SETTINGS',
      'ActivityAction.SETTINGS 值异常'
    );
    assertResult(
      IntentLauncher.ResultCode.Success === -1 &&
        IntentLauncher.ResultCode.Canceled === 0 &&
        IntentLauncher.ResultCode.FirstUser === 1,
      'ResultCode 枚举值异常'
    );
    const isSupported = Platform.OS === 'android' || String(Platform.OS) === 'harmony';
    if (!isSupported) {
      let unavailable = false;
      try {
        await IntentLauncher.startActivityAsync(IntentLauncher.ActivityAction.SETTINGS);
      } catch (error) {
        const code = (error as { code?: string })?.code;
        const msg = error instanceof Error ? error.message : String(error);
        unavailable = code === 'ERR_UNAVAILABLE' || /not available/i.test(msg);
      }
      assertResult(unavailable, `不支持平台（${Platform.OS}）未抛出 UnavailabilityError`);
      throw new CaseConditionError(
        `当前平台（${Platform.OS}）不支持原生 Intent / Want 跳转（仅 Android 与 HarmonyOS 支持），ActivityAction/ResultCode 枚举校验已通过。`
      );
    }
    const bridge = requireOptionalNativeModule<Record<string, unknown>>('ExpoIntentLauncher');
    const names = ['startActivity', 'openApplication', 'getApplicationIcon'];
    const missing = names.filter((name) => typeof bridge?.[name] !== 'function');
    assertResult(missing.length === 0, `未注册的方法：${missing.join('、')}`);

    let rejectedTypeError = false;
    try {
      await IntentLauncher.startActivityAsync('');
    } catch (error) {
      rejectedTypeError = error instanceof TypeError;
    }
    assertResult(rejectedTypeError, '空 activityAction 未按预期拒绝 TypeError');
    return `枚举校验通过 | 原生方法：${names.join('、')} | 空 action 拒绝 TypeError=true`;
  }
  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'跨平台运行：Android 与 HarmonyOS 校验枚举、原生方法注册及参数校验；iOS 校验枚举与 UnavailabilityError。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「检查跳转接口」。'}</Text>
        <Text>{'2. 在 Result 中核对枚举值、方法注册及空参数校验结果。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="校验跳转接口与枚举常量">
        <ActionButton
          label="检查跳转接口"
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
