import { Platform, Text } from 'react-native';
import * as Device from 'expo-device';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = 'Android 返回布尔值并与系统未知应用安装开关一致；HarmonyOS/iOS/Web 为 Android 特有 API，直接显示条件不满足。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'android') {
      let unavailableCode = '';
      try {
        await Device.isSideLoadingEnabledAsync();
      } catch (error) {
        unavailableCode = typeof error === 'object' && error && 'code' in error ? String(error.code) : String(error);
      }
      assertResult(
        unavailableCode === 'ERR_UNAVAILABLE',
        `非 Android 平台调用 isSideLoadingEnabledAsync 预期抛出 ERR_UNAVAILABLE，实际=${unavailableCode || '未抛错'}`
      );
      throw new CaseConditionError(
        '该 API（isSideLoadingEnabledAsync）为 Android 平台特有，HarmonyOS 不适用（已验证调用安全抛出 UnavailabilityError，不会崩溃）。'
      );
    }
    const allowed = await Device.isSideLoadingEnabledAsync();
    assertResult(typeof allowed === 'boolean', '返回值不是布尔值。');
    return '系统当前允许此应用请求安装外部软件包：' + allowed;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'仅 Android（需声明 REQUEST_INSTALL_PACKAGES）。HarmonyOS 属于不适用平台。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「读取外部应用安装权限」。'}</Text>
        <Text>{'2. 在「执行结果」确认：HarmonyOS 显示「条件不满足」且无崩溃；Android 返回布尔值并与系统开关一致。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'读取外部应用安装权限'}>
        <ActionButton
          label={'读取外部应用安装权限'}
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
