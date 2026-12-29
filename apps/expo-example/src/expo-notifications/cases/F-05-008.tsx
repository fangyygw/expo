import * as API from 'expo-notifications';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { checkNotificationTask } from '../notificationFixtures';

const expected =
  'BackgroundNotificationTaskResult 枚举导出完整；registerTaskAsync 注册后 isTaskRegisteredAsync 返回 true，结束时自动清理。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    assertResult(
      API.BackgroundNotificationTaskResult.NoData !== undefined &&
        API.BackgroundNotificationTaskResult.NewData !== undefined &&
        API.BackgroundNotificationTaskResult.Failed !== undefined,
      'BackgroundNotificationTaskResult 枚举导出不完整。'
    );
    return checkNotificationTask(false);
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'依赖 expo-task-manager；iOS 需启用 UIBackgroundModes: remote-notification，否则提示条件不满足。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「注册本应用通知测试任务」。'}</Text>
        <Text>{'2. 在「执行结果」核对任务注册状态与枚举校验结果。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="注册本应用通知测试任务">
        <ActionButton
          label="注册本应用通知测试任务"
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
