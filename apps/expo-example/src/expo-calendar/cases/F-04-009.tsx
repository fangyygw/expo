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
      await reminder.delete();
      assertResult(!(await calendar.listReminders()).some((item) => item.id === reminder.id), '删除后仍返回该提醒。');
      return '提醒已从查询结果移除。';
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"仅 iOS，允许提醒事项访问。使用本页创建的独立提醒清单。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「删除测试提醒」。程序执行 ExpoCalendarReminder.delete 并读取结果。"}</Text>
        <Text>{"2. 在「执行结果」核对字段。临时日历及事件会在本次测试结束时删除。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"删除测试提醒"}>
        <ActionButton
          label={"删除测试提醒"}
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
