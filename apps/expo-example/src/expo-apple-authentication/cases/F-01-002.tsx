import * as AppleAuth from 'expo-apple-authentication';
import { Platform, Text } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const sampleName: AppleAuth.AppleAuthenticationFullName = {
  namePrefix: null,
  givenName: 'Ada',
  middleName: null,
  familyName: 'Lovelace',
  nameSuffix: null,
  nickname: null,
};

const expected =
  'iOS 上 default/short/long 均返回包含有效文本的本地化姓名；Android 与 HarmonyOS 按预期抛出 UnavailabilityError。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'ios') {
      let unavailable = false;
      let detail = '';
      try {
        AppleAuth.formatFullName(sampleName, 'default');
      } catch (error) {
        const code = (error as { code?: string })?.code ?? '';
        const msg = error instanceof Error ? error.message : String(error);
        detail = code ? `${code}: ${msg}` : msg;
        unavailable = code === 'ERR_UNAVAILABLE' || /not available/i.test(msg);
      }
      assertResult(unavailable, `不支持平台（${Platform.OS}）未抛出 UnavailabilityError：${detail}`);
      throw new CaseConditionError(
        `当前平台（${Platform.OS}）不支持 Apple formatFullName（仅 iOS 支持），已按预期返回 UnavailabilityError（${detail}）。`
      );
    }

    const def = AppleAuth.formatFullName(sampleName, 'default');
    const short = AppleAuth.formatFullName(sampleName, 'short');
    const long = AppleAuth.formatFullName(sampleName, 'long');
    assertResult(def.length > 0 && short.length > 0 && long.length > 0, '格式化结果不应为空');
    return `default="${def}" | short="${short}" | long="${long}"`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'跨平台运行：iOS 执行真实姓名格式化；Android 与 HarmonyOS 校验 UnavailabilityError。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「验证姓名格式化」。'}</Text>
        <Text>{'2. 在 Result 中核对各样式输出或平台不支持说明。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="格式化 Apple 姓名对象 formatFullName">
        <ActionButton
          label="验证姓名格式化"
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
