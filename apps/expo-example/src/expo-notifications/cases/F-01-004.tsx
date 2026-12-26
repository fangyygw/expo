import { Text } from 'react-native';
import * as API from 'expo-notifications';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withScheduled } from '../notificationFixtures';

const expected = "在系统待触发列表中找到本轮唯一通知。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withScheduled(async (id) => {
      const row = (await API.getAllScheduledNotificationsAsync()).find((item) => item.identifier === id);
      assertResult(row?.content.title === 'Expo Demo 测试通知', '回读的 ID 或标题不符。');
      return '本轮通知已预约，检查完自动取消。';
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用真机并允许通知权限（HarmonyOS 后台定时提醒额外要求宿主包在 AppGallery Connect 开通「代理提醒」开放能力权益）。涉及清理只操作本页样例通知。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「预约临时通知」，程序用本次创建的样例执行 scheduleNotificationAsync。"}</Text>
        <Text>{"2. 在「执行结果」核对状态。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"预约临时通知"}>
        <ActionButton
          label={"预约临时通知"}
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
