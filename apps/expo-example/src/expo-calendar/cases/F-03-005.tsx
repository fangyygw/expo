import * as API from 'expo-calendar';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withEvent } from '../calendarFixtures';

const expected = '创建的测试日程可被回读，标题一致且开始时间戳精确匹配到分钟，结束后自动清理。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withEvent(async ({ event, start, title }) => {
      const saved = await API.ExpoCalendarEvent.get(event.id);
      const savedStartMs = new Date(saved.startDate).getTime();
      assertResult(
        saved.title === title && savedStartMs === start.getTime(),
        `日期或标题错误：期望 ${title}/${start.toISOString()}，实际 ${saved.title}/${saved.startDate}`
      );
      return `日程创建并回读一致：id=${saved.id}，title=${saved.title}，startDate=${new Date(saved.startDate).toISOString()}`;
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
            '1. 点击「创建测试日程」。程序调用 calendar.createEvent 写入测试日程后按 ID 回读校验。\n2. 在「执行结果」核对日程 ID、标题与 ISO 开始时间。'
          }
        </Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="创建测试日程">
        <ActionButton
          label="创建测试日程"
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
