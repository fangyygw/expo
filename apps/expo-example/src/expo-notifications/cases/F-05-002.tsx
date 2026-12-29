import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { checkPushSubscription } from '../notificationFixtures';

const expected = 'iOS / Android / HarmonyOS 均能创建 addPushTokenListener 订阅并通过 remove 正常退订。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return checkPushSubscription('token');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'可在 iOS / Android / HarmonyOS 三端验证监听订阅与退订生命周期；实际令牌刷新事件需由系统推送服务触发。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「登记设备推送变更事件」。'}</Text>
        <Text>{'2. 在「执行结果」核对订阅与退订状态。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="登记设备推送变更事件">
        <ActionButton
          label="登记设备推送变更事件"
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
