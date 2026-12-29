import * as API from 'expo-notifications';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { responseSummary, sendLocalSampleNotification } from '../notificationFixtures';

const expected =
  '发送并点击测试通知后，useLastNotificationResponse 实时更新并与 getLastNotificationResponse 一致；无回应（null / undefined）时提示条件不满足。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const response = API.useLastNotificationResponse();

  const liveLabel =
    response === undefined
      ? 'undefined（初始加载中）'
      : response === null
        ? 'null（暂无回应）'
        : `${response.notification.request.identifier} (${response.actionIdentifier})`;

  async function sendSample() {
    const id = await sendLocalSampleNotification('last-hook');
    return `已发送本页测试通知（ID：${id}）。请点击该通知返回本页后，观察下方 Hook 实时值并点击「读取最近回应 Hook」。`;
  }

  async function verify() {
    const summary = responseSummary(response);
    const sync = API.getLastNotificationResponse();
    assertResult(
      sync?.notification.request.identifier === response?.notification.request.identifier,
      `Hook 返回（${response?.notification.request.identifier}）与同步 API（${sync?.notification.request.identifier}）不一致。`
    );
    return summary + '（与同步读取一致）';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'可在 iOS / Android / HarmonyOS 真机运行；请先授予系统通知权限。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 若下方显示 null/undefined，先点击「发送本页测试通知」，在通知栏点击该通知返回本页。'}</Text>
        <Text>{'2. 核对下方「当前 Hook 值」更新后，点击「读取最近回应 Hook」。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="读取最近回应 Hook">
        <DataRow label="当前 Hook 值" value={liveLabel} />
        <ActionRow>
          <ActionButton
            label="发送本页测试通知"
            tone="secondary"
            disabled={state.phase === 'running'}
            onPress={() => void run(sendSample)}
          />
          <ActionButton
            label="读取最近回应 Hook"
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
