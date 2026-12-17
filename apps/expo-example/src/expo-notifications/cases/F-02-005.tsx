import { Text } from 'react-native';
import * as API from 'expo-notifications';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withPresented } from '../notificationFixtures';

const expected = "通知栏查询或前台处理结果符合指定操作。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withPresented(async (id) => {
      const rows = await API.getPresentedNotificationsAsync();
      if (rows.some((row) => row.request.identifier !== id)) throw new CaseConditionError('仍有其他通知展示，未执行全部关闭。');
      await API.dismissAllNotificationsAsync();
      assertResult((await API.getPresentedNotificationsAsync()).length === 0, '通知栏仍存在本应用展示条目。');
      return '关闭后列表为空。';
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用独立 Demo 设备，允许通知权限。涉及清理只操作本页样例通知。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「移除测试设备上的展示通知」，程序用本次创建的样例执行 dismissAllNotificationsAsync。"}</Text>
        <Text>{"2. 在「执行结果」核对状态。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"移除测试设备上的展示通知"}>
        <ActionButton
          label={"移除测试设备上的展示通知"}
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
