import { Platform, Text } from 'react-native';
import * as API from 'expo-application';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "返回 development、production 或模拟器的 null。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'ios') throw new CaseConditionError('仅 iOS 提供 APNs 环境。');
    const value = await API.getIosPushNotificationServiceEnvironmentAsync();
    assertResult(value === null || value === 'development' || value === 'production', 'APNs 环境值无效。');
    return 'APNs 环境：' + String(value);
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"仅 iOS。设备测试包需要 APNs entitlement；模拟器返回 null。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「读取 APNs 环境」。"}</Text>
        <Text>{"2. 在「执行结果」核对返回值，真机对照该构建启用的 APNs 环境。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"读取 APNs 环境"}>
        <ActionButton
          label={"读取 APNs 环境"}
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
