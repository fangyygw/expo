import * as API from 'expo-notifications';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withPresented } from '../notificationFixtures';

const expected = '调用 dismissNotificationAsync 后，通知栏中不再存在本轮通知 ID。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withPresented(async (id) => {
      await API.dismissNotificationAsync(id);
      const after = await API.getPresentedNotificationsAsync();
      assertResult(!after.some((row) => row.request.identifier === id), '移除后通知栏仍存在本次通知。');
      return `已移除本轮展示通知（ID：${id}），当前通知栏剩余 ${after.length} 条。`;
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'可在 iOS / Android / HarmonyOS 真机运行；请先授予系统通知权限。仅移除本页生成的临时通知。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「移除本次展示的通知」。'}</Text>
        <Text>{'2. 在「执行结果」核对移除后的条数。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="移除本次展示的通知">
        <ActionButton
          label="移除本次展示的通知"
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
