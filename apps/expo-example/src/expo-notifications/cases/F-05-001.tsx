import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { checkPushSubscription } from '../notificationFixtures';

const expected = 'Android 校验 addNotificationsDroppedListener 订阅与 remove 退订正常；iOS / HarmonyOS 提示条件不满足。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return checkPushSubscription('dropped');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'本监听仅由 Android FCM 报告；iOS / HarmonyOS 将返回条件不满足。真实丢弃事件需外部 FCM 推送服务触发。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「登记推送丢弃事件」。'}</Text>
        <Text>{'2. 在「执行结果」核对订阅/退订结果或平台不适用说明。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="登记推送丢弃事件">
        <ActionButton
          label="登记推送丢弃事件"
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
