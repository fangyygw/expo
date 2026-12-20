import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withEvent } from '../calendarFixtures';

const expected = '调用 event.delete() 后，calendar.listEvents 时间窗内不再包含该日程 ID。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withEvent(async ({ calendar, event, from, to, markEventDeleted }) => {
      const targetId = event.id;
      await event.delete();
      markEventDeleted();
      const rows = await calendar.listEvents(from, to);
      assertResult(
        !rows.some((item) => item.id === targetId),
        `事件删除后仍可查询到 id=${targetId}`
      );
      return `已删除事件 id=${targetId}，时间窗内剩余事件数 = ${rows.length}`;
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>已授予日历读写权限。此用例仅创建并删除本次临时日程与临时日历。</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>
          {
            '1. 点击「清理一个测试事件」。程序新建临时日程后调用 event.delete() 并复查时间窗。\n2. 在「执行结果」确认事件已移除且剩余数为 0。'
          }
        </Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="清理一个测试事件">
        <ActionButton
          label="清理一个测试事件"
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
