import { Text } from 'react-native';
import * as API from 'expo-notifications';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "授权状态与 granted、canAskAgain 一致。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const value = await API.requestPermissionsAsync();
    assertResult(['granted','denied','undetermined'].includes(value.status) && value.granted === (value.status === 'granted') &&
      typeof value.canAskAgain === 'boolean', '通知权限返回字段不符。');
    return JSON.stringify({ status: value.status, granted: value.granted, canAskAgain: value.canAskAgain });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用独立 Demo 设备，允许通知权限。涉及清理只操作本页样例通知。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「申请通知权限」，按需要处理系统弹窗。"}</Text>
        <Text>{"2. 在「执行结果」中核对授权字段。"}</Text>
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
        <CaseResult state={state} expected={expected} />
      </Panel>
    </>
  );
}
