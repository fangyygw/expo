import * as API from 'expo-notifications';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withScheduled } from '../notificationFixtures';

const expected = '在系统待触发列表中找到本轮唯一通知 ID 与标题，检查结束后自动取消。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withScheduled(async (id) => {
      const row = (await API.getAllScheduledNotificationsAsync()).find((item) => item.identifier === id);
      assertResult(row?.content.title === 'Expo Demo 测试通知', '回读的 ID 或标题不符。');
      return `已预约并回读命中（ID：${id}，标题：${row.content.title}），随后自动取消。`;
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'使用真机并允许通知权限（HarmonyOS 后台定时提醒额外要求宿主包开通 AGC「代理提醒」开放能力权益）。仅操作本页临时 ID。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「预约临时通知」。'}</Text>
        <Text>{'2. 在「执行结果」核对预约 ID 或系统权益限制说明。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="预约临时通知">
        <ActionButton
          label="预约临时通知"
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
