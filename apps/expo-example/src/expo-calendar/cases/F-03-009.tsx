import * as API from 'expo-calendar';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withEvent } from '../calendarFixtures';

const expected = '调用 event.update() 修改标题、备注与地点后，按 ID 重新读取全部返回新值。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withEvent(async ({ event, title }) => {
      const nextTitle = title + '-updated';
      const nextNotes = 'Updated note';
      const nextLocation = 'Meeting Room A';
      await event.update({ title: nextTitle, notes: nextNotes, location: nextLocation });
      const reread = await API.ExpoCalendarEvent.get(event.id);
      assertResult(
        reread.title === nextTitle &&
          reread.notes === nextNotes &&
          reread.location === nextLocation,
        `事件更新未生效：期望 title=${nextTitle}, notes=${nextNotes}, location=${nextLocation}；实际 title=${reread.title}, notes=${reread.notes}, location=${reread.location}`
      );
      return `更新并回读通过：title ${title} -> ${reread.title}，notes=${reread.notes}，location=${reread.location}`;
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
            '1. 点击「修改测试事件标题」。程序创建临时日程后执行 event.update 修改标题、备注和地点，再按 ID 重新读取。\n2. 在「执行结果」核对更新前后的实测值。'
          }
        </Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="修改测试事件标题">
        <ActionButton
          label="修改测试事件标题"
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
