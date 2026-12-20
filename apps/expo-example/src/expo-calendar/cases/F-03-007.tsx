import * as API from 'expo-calendar';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withEvent } from '../calendarFixtures';

const expected = 'listEvents 传入日历 ID 列表与 Calendar 对象列表两种形式均能查到新建测试日程。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withEvent(async ({ calendar, event, from, to }) => {
      const byIds = await API.listEvents([calendar.id], from, to);
      const byObjs = await API.listEvents([calendar], from, to);
      assertResult(
        byIds.some((item) => item.id === event.id) && byObjs.some((item) => item.id === event.id),
        `两种参数形式的查询不一致：byIds=${byIds.length}，byObjs=${byObjs.length}`
      );
      return `两种入参均命中 eventId=${event.id}（ID 列表返回 ${byIds.length} 条，Calendar 对象列表返回 ${byObjs.length} 条）`;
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
            '1. 点击「查找临时日历的日程」。程序分别用 [calendar.id] 和 [calendar] 调用 listEvents。\n2. 在「执行结果」确认两种入参均查到本次测试日程。'
          }
        </Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="查找临时日历的日程">
        <ActionButton
          label="查找临时日历的日程"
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
