import { Text } from 'react-native';
import * as API from 'expo-calendar';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withEvent } from '../calendarFixtures';

const expected = "系统选择器或表单正常打开并返回取消或关闭的结果。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withEvent(async ({ event }) => {
      const result = await event.editInCalendar();
      assertResult(result.action === 'canceled' || result.action === 'done', '编辑表单未正常取消或关闭。');
      return '编辑器结果：' + result.action;
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"授权日历访问。此用例仅写入本次创建的临时数据。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「打开测试日程编辑器」。"}</Text>
        <Text>{"2. 观察系统界面，取消或返回。不保存额外日程。"}</Text>
        <Text>{"3. 查看「执行结果」中的系统 action 或选择状态。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"打开测试日程编辑器"}>
        <ActionButton
          label={"打开测试日程编辑器"}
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
