import { Text } from 'react-native';
import * as API from 'expo-notifications';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withScheduled } from '../notificationFixtures';

const expected = "仅在没有其他预约时执行，清理后待发列表为空。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withScheduled(async (id) => {
      const before = await API.getAllScheduledNotificationsAsync();
      if (before.some((item) => item.identifier !== id)) throw new CaseConditionError('Demo 中还有其他通知预约，未运行清空。');
      assertResult(before.some((item) => item.identifier === id), '没有发现准备的测试预约。');
      await API.cancelAllScheduledNotificationsAsync();
      assertResult((await API.getAllScheduledNotificationsAsync()).length === 0, '未清空当前预约列表。');
      return '唯一测试预约已取消。';
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用真机并允许通知权限（HarmonyOS 后台定时提醒额外要求宿主包在 AppGallery Connect 开通「代理提醒」开放能力权益）。涉及清理只操作本页样例通知。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「清空专用测试预约」，程序用本次创建的样例执行 cancelAllScheduledNotificationsAsync。"}</Text>
        <Text>{"2. 在「执行结果」核对状态。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"清空专用测试预约"}>
        <ActionButton
          label={"清空专用测试预约"}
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
