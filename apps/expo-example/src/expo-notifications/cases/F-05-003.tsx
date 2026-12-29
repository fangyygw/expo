import * as API from 'expo-notifications';
import { Platform, Text } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = '推送配置齐全的真机返回非空 DevicePushToken（type/data）；未配置推送或模拟器/断网受限时提示条件不满足。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    let token: API.DevicePushToken;
    try {
      token = await API.getDevicePushTokenAsync();
    } catch (error) {
      const code = (error as { code?: string })?.code;
      const message = error instanceof Error ? error.message : String(error);
      if (
        code === 'ERR_PUSH_NOT_CONFIGURED' ||
        code === 'ERR_PUSH_UNAVAILABLE' ||
        code === 'ERR_PUSH_NETWORK' ||
        /pushKitEnabled|not configured|entitlement|FIS_AUTH_ERROR|aps-environment|not supported in the simulator|FirebaseApp is not initialized|googleServicesFile|Firebase Messaging|SERVICE_NOT_AVAILABLE|AUTHENTICATION_FAILED/i.test(
          message
        )
      ) {
        throw new CaseConditionError(`当前宿主或设备环境（${Platform.OS}）暂无法获取推送令牌：${message}`);
      }
      throw error;
    }
    assertResult(
      typeof token.type === 'string' && typeof token.data === 'string' && token.data.length > 0,
      '推送标识结构或内容无效。'
    );
    return `设备推送类型：${token.type}；已取得非空标识（不显示原始内容）。`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'需要已配置 Push Kit（HarmonyOS）/ APNs（iOS 真机）/ Firebase（Android）的签名包；未配置时提示条件不满足。用例不会展示令牌内容。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「领取设备测试推送标识」。'}</Text>
        <Text>{'2. 在「执行结果」核对返回类型或未配置说明。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="领取设备测试推送标识">
        <ActionButton
          label="领取设备测试推送标识"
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
