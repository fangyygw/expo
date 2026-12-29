import * as API from 'expo-notifications';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, Panel } from '../../ui';
import { responseSummary, sendLocalSampleNotification } from '../notificationFixtures';

const expected =
  '发送并点击测试通知后，getLastNotificationResponseAsync（@deprecated）返回有效通知 ID 与 actionIdentifier；无回应时提示条件不满足。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function sendSample() {
    const id = await sendLocalSampleNotification('last-async');
    return `已发送本页测试通知（ID：${id}）。请点击该通知返回本页后，再点击「异步读取通知回应」。`;
  }

  async function verify() {
    return responseSummary(await API.getLastNotificationResponseAsync());
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'可在 iOS / Android / HarmonyOS 真机运行；本 API 在上游已标注 @deprecated（推荐使用同步版 getLastNotificationResponse）。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 若尚无回应，先点击「发送本页测试通知」，在通知栏点击该通知返回本页。'}</Text>
        <Text>{'2. 点击「异步读取通知回应」，在「执行结果」核对回应字段。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="异步读取通知回应">
        <ActionRow>
          <ActionButton
            label="发送本页测试通知"
            tone="secondary"
            disabled={state.phase === 'running'}
            onPress={() => void run(sendSample)}
          />
          <ActionButton
            label="异步读取通知回应"
            disabled={state.phase === 'running'}
            onPress={() => void run(verify)}
          />
        </ActionRow>
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={expected} />
      </Panel>
    </>
  );
}
