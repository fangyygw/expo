import { Text } from 'react-native';
import * as API from 'expo-notifications';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { checkNotificationTask } from '../notificationFixtures';

const expected = "获得匹配的原生返回或任务状态。涉及远程推送的场景需用专用测试项目复核投递。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return checkNotificationTask(true);
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"仅使用专用测试包和有权操作的测试推送项目。用例不会展示推送标识内容。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「注销本应用通知测试任务」，程序用本次创建的样例执行 unregisterTaskAsync。"}</Text>
        <Text>{"2. 在「执行结果」核对状态。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"注销本应用通知测试任务"}>
        <ActionButton
          label={"注销本应用通知测试任务"}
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
