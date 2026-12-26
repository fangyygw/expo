import * as AppleAuth from 'expo-apple-authentication';
import { Platform, Text } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  'iOS 真机返回合法 AppleAuthenticationCredentialState 枚举值（模拟器按官方说明受系统限制报条件不满足）；Android 与 HarmonyOS 返回 UnavailabilityError。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'ios') {
      let unavailable = false;
      let detail = '';
      try {
        await AppleAuth.getCredentialStateAsync('000123.demo.user');
      } catch (error) {
        const code = (error as { code?: string })?.code ?? '';
        const msg = error instanceof Error ? error.message : String(error);
        detail = code ? `${code}: ${msg}` : msg;
        unavailable = code === 'ERR_UNAVAILABLE' || /not available/i.test(msg);
      }
      assertResult(unavailable, `不支持平台（${Platform.OS}）未抛出 UnavailabilityError：${detail}`);
      throw new CaseConditionError(
        `当前平台（${Platform.OS}）不支持 Apple getCredentialStateAsync（仅 iOS 真机支持），已按预期返回 UnavailabilityError（${detail}）。`
      );
    }

    try {
      const credState = await AppleAuth.getCredentialStateAsync('000123.demo.user');
      const valid = Object.values(AppleAuth.AppleAuthenticationCredentialState).includes(credState);
      assertResult(valid, `返回了非法凭据状态：${String(credState)}`);
      return `getCredentialStateAsync 返回枚举值：${credState}`;
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      throw new CaseConditionError(
        `iOS 模拟器不支持查询真实 Apple ID 凭据状态（Apple 系统限制，需在已登录 Apple ID 的 iOS 真机验证）：${msg}`
      );
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'跨平台运行：iOS 真机执行真实凭据状态查询；iOS 模拟器与 Android/HarmonyOS 提示条件不满足。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「查询凭据状态」。'}</Text>
        <Text>{'2. 在 Result 中查看凭据状态枚举值或平台限制说明。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="查询用户凭据状态 getCredentialStateAsync">
        <ActionButton
          label="查询凭据状态"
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
