import * as API from 'expo-notifications';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { requireOwnResponse, sendLocalSampleNotification } from '../notificationFixtures';

const expected = '仅当最近回应来自本 Demo 测试通知时执行清除，清除后 getLastNotificationResponse 返回 null。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function sendSample() {
    const id = await sendLocalSampleNotification('clear-sync');
    return `已发送本页测试通知（ID：${id}）。请点击该通知返回本页后，再点击「清除本地样例回应」。`;
  }

  async function verify() {
    const id = requireOwnResponse();
    API.clearLastNotificationResponse();
    assertResult(API.getLastNotificationResponse() === null, '清除后仍读到通知回应。');
    return `已清除本 Demo 回应（ID：${id}），同步回读为 null。`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'可在 iOS / Android / HarmonyOS 真机运行；为避免误清其他回应，仅在最近回应来自本 Demo 测试通知时清除。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 若尚无本 Demo 回应，先点击「发送本页测试通知」并在通知栏点击该通知返回本页。'}</Text>
        <Text>{'2. 点击「清除本地样例回应」，在「执行结果」确认已置空为 null。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="清除本地样例回应">
        <ActionRow>
          <ActionButton
            label="发送本页测试通知"
            tone="secondary"
            disabled={state.phase === 'running'}
            onPress={() => void run(sendSample)}
          />
          <ActionButton
            label="清除本地样例回应"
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
