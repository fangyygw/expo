import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { checkNotificationTask } from '../notificationFixtures';

const expected = '任务注册后 isTaskRegisteredAsync 为 true，调用 unregisterTaskAsync 后变为 false。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return checkNotificationTask(true);
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'依赖 expo-task-manager；iOS 需启用 UIBackgroundModes: remote-notification，否则提示条件不满足。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「注销本应用通知测试任务」。'}</Text>
        <Text>{'2. 在「执行结果」核对 true → false 状态流转。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="注销本应用通知测试任务">
        <ActionButton
          label="注销本应用通知测试任务"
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
