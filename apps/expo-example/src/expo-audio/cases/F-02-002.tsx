import * as api from 'expo-audio';

import { Platform, Text } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

import { assertResult } from '../../validation/publicTypes';

const expected = Platform.OS === 'ios'
  ? 'expo-audio 的通知权限接口仅适用于 Android 和鸿蒙，iOS 会显示条件不满足。'
  : '状态为 granted、denied 或 undetermined，granted 与状态一致。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {


    if (Platform.OS === 'ios') {
      throw new CaseConditionError(expected);
    }
    const response = await api.requestNotificationPermissionsAsync();
    assertResult(['granted', 'denied', 'undetermined'].includes(response.status) &&
      typeof response.canAskAgain === 'boolean' && response.granted === (response.status === 'granted'), '权限字段不一致');
    return JSON.stringify(response);
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"安装包含 expo-audio 的测试包。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「申请通知权限」。"}</Text>
        <Text>{"2. 处理系统授权提示，查看状态、granted 和 canAskAgain。 在「执行结果」核对实际回显。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"申请通知权限"}>
        <ActionButton
          label={"申请通知权限"}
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
