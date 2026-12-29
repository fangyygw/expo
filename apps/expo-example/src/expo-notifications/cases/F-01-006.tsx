import * as API from 'expo-notifications';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withScheduled } from '../notificationFixtures';

const expected = '取消后预约列表中不再有本次临时 ID。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withScheduled(async (id) => {
      await API.cancelScheduledNotificationAsync(id);
      const after = await API.getAllScheduledNotificationsAsync();
      assertResult(!after.some((item) => item.identifier === id), '取消后仍存在本次预约。');
      return `已取消测试预约（ID：${id}），剩余待发 ${after.length} 条。`;
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'使用真机并允许通知权限（HarmonyOS 后台定时提醒额外要求开通 AGC「代理提醒」开放能力权益）。仅操作本页临时 ID。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「取消本轮通知」。'}</Text>
        <Text>{'2. 在「执行结果」核对取消后的状态。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="取消本轮通知">
        <ActionButton
          label="取消本轮通知"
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
