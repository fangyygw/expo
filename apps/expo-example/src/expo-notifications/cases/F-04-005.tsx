import * as API from 'expo-notifications';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { requireOwnResponse, sendLocalSampleNotification } from '../notificationFixtures';

const expected =
  '仅当最近回应来自本 Demo 测试通知时调用 clearLastNotificationResponseAsync（@deprecated），清除后返回 null。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function sendSample() {
    const id = await sendLocalSampleNotification('clear-async');
    return `已发送本页测试通知（ID：${id}）。请点击该通知返回本页后，再点击「异步清除本地样例回应」。`;
  }

  async function verify() {
    const id = requireOwnResponse();
    await API.clearLastNotificationResponseAsync();
    assertResult((await API.getLastNotificationResponseAsync()) === null, '异步清除后仍读到通知回应。');
    return `已异步清除本 Demo 回应（ID：${id}），回读为 null。`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'可在 iOS / Android / HarmonyOS 真机运行；本 API 在上游已标注 @deprecated（推荐使用同步版 clearLastNotificationResponse）。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 若尚无本 Demo 回应（或刚被 F-04-004 清空），先点击「发送本页测试通知」并在通知栏点击该通知返回本页。'}</Text>
        <Text>{'2. 点击「异步清除本地样例回应」，在「执行结果」确认已置空为 null。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="异步清除本地样例回应">
        <ActionRow>
          <ActionButton
            label="发送本页测试通知"
            tone="secondary"
            disabled={state.phase === 'running'}
            onPress={() => void run(sendSample)}
          />
          <ActionButton
            label="异步清除本地样例回应"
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
