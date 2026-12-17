import { Text } from 'react-native';
import * as API from 'expo-notifications';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { responseSummary } from '../notificationFixtures';

const expected = "回应由通知 ID 与 actionIdentifier 识别，清除只针对测试通知。";

export default function TestCase() {
  const { state, run } = useCaseResult();
  const response = API.useLastNotificationResponse();
  async function verify() {
    return responseSummary(response);
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用独立 Demo 设备，允许通知权限。涉及清理只操作本页样例通知。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「读取最近回应 Hook」。如果用例预约本地测试通知，等待其显示。"}</Text>
        <Text>{"2. 点击测试通知以产生回应，用例结果应显示本轮事件或读取状态。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"读取最近回应 Hook"}>
        <ActionButton
          label={"读取最近回应 Hook"}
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
