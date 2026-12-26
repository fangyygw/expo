import * as AppleAuth from 'expo-apple-authentication';
import { Platform, Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  '6 组公开枚举常量定义完整，且 isAvailableAsync() 在 iOS 返回 true、在 Android 与 HarmonyOS 返回 false。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    assertResult(
      AppleAuth.AppleAuthenticationButtonStyle.BLACK === 2 &&
        AppleAuth.AppleAuthenticationButtonStyle.WHITE === 0 &&
        AppleAuth.AppleAuthenticationButtonType.SIGN_IN === 0 &&
        AppleAuth.AppleAuthenticationCredentialState.AUTHORIZED === 1 &&
        AppleAuth.AppleAuthenticationOperation.LOGIN === 1 &&
        AppleAuth.AppleAuthenticationScope.EMAIL === 1 &&
        AppleAuth.AppleAuthenticationUserDetectionStatus.LIKELY_REAL === 2,
      '公开枚举常量值异常'
    );
    const available = await AppleAuth.isAvailableAsync();
    const expectedAvailable = Platform.OS === 'ios';
    assertResult(
      available === expectedAvailable,
      `平台 ${Platform.OS} 的 isAvailableAsync() 预期为 ${expectedAvailable}，实际为 ${available}`
    );
    return `platform=${Platform.OS} | isAvailableAsync()=${available} | 6 组公开枚举校验通过`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'跨平台运行（iOS、Android、HarmonyOS），不会弹出登录界面。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「检测能力与枚举」。'}</Text>
        <Text>{'2. 在 Result 中核对平台能力返回值与枚举校验结果。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="检测 Apple 登录可用性与公开枚举常量">
        <ActionButton
          label="检测能力与枚举"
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
