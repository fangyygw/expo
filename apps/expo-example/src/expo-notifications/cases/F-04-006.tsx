import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { observeLocalNotification } from '../notificationFixtures';

const expected = '投递临时即时通知后 5 秒内收到本轮 received 回调，随后自动退订并清理测试通知。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return observeLocalNotification('received');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'可在 iOS / Android / HarmonyOS 真机运行；请先授予系统通知权限并保持应用在前台。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「验证通知接收事件」，无需点击通知，等待自动判定。'}</Text>
        <Text>{'2. 在「执行结果」核对回调通知 ID。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="验证通知接收事件">
        <ActionButton
          label="验证通知接收事件"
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
