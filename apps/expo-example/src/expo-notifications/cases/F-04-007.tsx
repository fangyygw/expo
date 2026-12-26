import { Text } from 'react-native';
import * as API from 'expo-notifications';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { observeLocalNotification } from '../notificationFixtures';

const expected = "回应由通知 ID 与 actionIdentifier 识别，清除只针对测试通知。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return observeLocalNotification('response');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用独立 Demo 设备，允许通知权限。涉及清理只操作本页样例通知。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「验证通知点击事件」，程序登记 addNotificationResponseReceivedListener 并投递一条本地测试通知至系统通知栏。"}</Text>
        <Text>{"2. 在 6 秒等待窗口内点击弹出的通知横幅（或下拉通知栏点击该通知）以触发 response 回调；若无人点击则提示条件不满足并自动清理。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"验证通知点击事件"}>
        <ActionButton
          label={"验证通知点击事件"}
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
