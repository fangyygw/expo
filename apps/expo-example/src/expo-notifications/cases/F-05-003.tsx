import { Platform, Text } from 'react-native';
import * as API from 'expo-notifications';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "获得匹配的原生返回或任务状态。涉及远程推送的场景需用专用测试项目复核投递。";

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
        /pushKitEnabled|not configured|entitlement|FIS_AUTH_ERROR|aps-environment|FirebaseApp is not initialized|googleServicesFile|Firebase Messaging/i.test(message)
      ) {
        throw new CaseConditionError(`当前宿主包（${Platform.OS}）未启用推送服务配置：${message}`);
      }
      throw error;
    }
    assertResult(typeof token.type === 'string' && typeof token.data === 'string' && token.data.length > 0, '推送标识结构或内容无效。');
    return '设备推送类型：' + token.type + '；已取得非空标识。';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"仅使用专用测试包和有权操作的测试推送项目。用例不会展示推送标识内容。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「领取设备测试推送标识」，程序用本次创建的样例执行 getDevicePushTokenAsync。"}</Text>
        <Text>{"2. 在「执行结果」核对状态。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"领取设备测试推送标识"}>
        <ActionButton
          label={"领取设备测试推送标识"}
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
