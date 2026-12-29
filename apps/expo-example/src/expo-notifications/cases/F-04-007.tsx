import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { observeLocalNotification } from '../notificationFixtures';

const expected = '15 秒内点击弹出通知横幅后，收到 response 回调且 actionIdentifier 等于 DEFAULT_ACTION_IDENTIFIER。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return observeLocalNotification('response');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'可在 iOS / Android / HarmonyOS 真机运行；请先授予系统通知权限并允许横幅通知。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「验证通知点击事件」，等待系统弹出测试通知横幅。'}</Text>
        <Text>{'2. 在 15 秒内点击通知横幅（或下拉通知栏点击）返回本页，在「执行结果」核对 ID 与 actionIdentifier。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="验证通知点击事件">
        <ActionButton
          label="验证通知点击事件"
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
