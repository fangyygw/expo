import { Text } from 'react-native';
import * as API from 'expo-notifications';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withPresented } from '../notificationFixtures';

const expected = "通知栏查询或前台处理结果符合指定操作。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withPresented(async (_id, handled) => {
      assertResult(handled, '前台通知没有经过本轮定义的处理器。');
      return '前台处理器收到本轮通知并允许显示。';
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用独立 Demo 设备，允许通知权限。涉及清理只操作本页样例通知。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「核对前台通知处理器」，程序用本次创建的样例执行 setNotificationHandler。"}</Text>
        <Text>{"2. 在「执行结果」核对状态。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"核对前台通知处理器"}>
        <ActionButton
          label={"核对前台通知处理器"}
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
