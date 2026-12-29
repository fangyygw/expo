import * as API from 'expo-notifications';
import { Text } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withScheduled } from '../notificationFixtures';

const expected = '仅在没有其他预约时执行 cancelAllScheduledNotificationsAsync，清理后待发列表为空。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withScheduled(async (id) => {
      const before = await API.getAllScheduledNotificationsAsync();
      if (before.some((item) => item.identifier !== id)) {
        throw new CaseConditionError('Demo 中还有其他通知预约，未运行清空。');
      }
      assertResult(before.some((item) => item.identifier === id), '没有发现准备的测试预约。');
      await API.cancelAllScheduledNotificationsAsync();
      const after = await API.getAllScheduledNotificationsAsync();
      assertResult(after.length === 0, '未清空当前预约列表。');
      return `已清空唯一测试预约（ID：${id}），清空前 ${before.length} 条 → 清空后 ${after.length} 条。`;
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'使用真机并允许通知权限（HarmonyOS 后台定时提醒额外要求开通 AGC「代理提醒」开放能力权益）。若存在其他预约会跳过清空。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「清空专用测试预约」。'}</Text>
        <Text>{'2. 在「执行结果」核对清空前后条数。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="清空专用测试预约">
        <ActionButton
          label="清空专用测试预约"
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
