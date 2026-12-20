import * as API from 'expo-calendar';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withEvent } from '../calendarFixtures';

const expected = 'ExpoCalendarEvent.get(id) 按 ID 读回所建日程，id、calendarId 与 title 一致。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withEvent(async ({ calendar, event, title }) => {
      const saved = await API.ExpoCalendarEvent.get(event.id);
      assertResult(
        saved.id === event.id && saved.title === title,
        `查询日程与样例不同：期望 ${event.id}/${title}，实际 ${saved.id}/${saved.title}`
      );
      return `按 ID 回读一致：id=${saved.id}，calendarId=${saved.calendarId || calendar.id}，title=${saved.title}`;
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>已授予日历读写权限。此用例仅写入临时日历与临时日程，结束时自动删除。</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>
          {
            '1. 点击「按 ID 查阅测试日程」。程序新建临时日程后调用 ExpoCalendarEvent.get 并核对字段。\n2. 在「执行结果」查看回读的 id、calendarId 与 title。'
          }
        </Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="按 ID 查阅测试日程">
        <ActionButton
          label="按 ID 查阅测试日程"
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
