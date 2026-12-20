import { Platform, Text } from 'react-native';
import * as Device from 'expo-device';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = 'Android/iOS 返回实验性布尔值（Web 返回 false）；HarmonyOS 受沙箱系统限制未提供免授权本地 Root 检测，显示条件不满足。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (String(Platform.OS) === 'harmony') {
      let unavailableCode = '';
      try {
        await Device.isRootedExperimentalAsync();
      } catch (error) {
        unavailableCode = typeof error === 'object' && error && 'code' in error ? String(error.code) : String(error);
      }
      assertResult(
        unavailableCode === 'ERR_UNAVAILABLE',
        `HarmonyOS 调用 isRootedExperimentalAsync 预期抛出 ERR_UNAVAILABLE，实际=${unavailableCode || '未抛错'}`
      );
      throw new CaseConditionError(
        'HarmonyOS 系统能力限制：沙箱未向三方应用开放免 AGC Profile 授权的本地 Root/越狱检测能力（已验证调用安全抛出 UnavailabilityError，不会崩溃）。如需系统完整性校验请使用 expo-app-integrity 并申请 Device Security Kit 权限。'
      );
    }
    const value = await Device.isRootedExperimentalAsync();
    assertResult(typeof value === 'boolean' && (Platform.OS !== 'web' || value === false), '返回值不符合平台约定。');
    return '实验性检测结果：' + value;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'使用 Android、iOS 或 Web。HarmonyOS 沙箱未开放免授权本地 Root 检测能力。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「查询实验性 Root 状态」。'}</Text>
        <Text>{'2. 在「执行结果」确认：HarmonyOS 显示「条件不满足」且安全抛 UnavailabilityError 无崩溃；其他平台返回布尔值。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'查询实验性 Root 状态'}>
        <ActionButton
          label={'查询实验性 Root 状态'}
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
