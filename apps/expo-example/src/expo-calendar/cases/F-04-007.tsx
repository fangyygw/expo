import { Text } from 'react-native';
import * as API from 'expo-calendar';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withReminder } from '../calendarFixtures';

const expected = "提醒变化应从测试日历或指定提醒的查询中读回。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withReminder(async ({ calendar, reminder, title }) => {
      assertResult(reminder.id, '测试提醒没有 ID。');
      const row = await API.ExpoCalendarReminder.get(reminder.id);
      assertResult(row.title === title, '提醒标题不匹配。');
      return '已用 ID 读回测试提醒。';
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"仅 iOS，允许提醒事项访问。使用本页创建的独立提醒清单。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「按 ID 读取提醒」。程序执行 ExpoCalendarReminder.get 并读取结果。"}</Text>
        <Text>{"2. 在「执行结果」核对字段。临时日历及事件会在本次测试结束时删除。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"按 ID 读取提醒"}>
        <ActionButton
          label={"按 ID 读取提醒"}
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
