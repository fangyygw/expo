import { Text } from 'react-native';
import * as API from 'expo-notifications';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { requireOwnResponse } from '../notificationFixtures';

const expected = "回应由通知 ID 与 actionIdentifier 识别，清除只针对测试通知。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    requireOwnResponse();
    await API.clearLastNotificationResponseAsync();
    assertResult(API.getLastNotificationResponse() === null, '清除后仍保留响应。');
    return '异步清除后结果为 null';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用独立 Demo 设备，允许通知权限。涉及清理只操作本页样例通知。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「异步清除本地样例回应」。如果用例预约本地测试通知，等待其显示。"}</Text>
        <Text>{"2. 点击测试通知以产生回应，用例结果应显示本轮事件或读取状态。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"异步清除本地样例回应"}>
        <ActionButton
          label={"异步清除本地样例回应"}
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
