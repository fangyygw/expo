import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withEvent } from '../calendarFixtures';

const expected = 'calendar.listEvents(from, to) 在时间窗内返回刚创建的测试日程 ID。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withEvent(async ({ calendar, event, from, to }) => {
      const rows = await calendar.listEvents(from, to);
      assertResult(
        rows.some((item) => item.id === event.id),
        `时间窗内找不到本次事件 id=${event.id}（返回 ${rows.length} 条）`
      );
      return `在时间窗 [${from.toISOString()}, ${to.toISOString()}] 内查到 ${rows.length} 条事件，命中 id=${event.id}`;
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
            '1. 点击「查阅单个日历的日程」。程序在临时日历创建日程后调用 calendar.listEvents 查询。\n2. 在「执行结果」核对查询窗口、返回数量和命中的事件 ID。'
          }
        </Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="查阅单个日历的日程">
        <ActionButton
          label="查阅单个日历的日程"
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
