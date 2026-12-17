import { Text } from 'react-native';
import * as API from 'expo-calendar';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withCalendar } from '../calendarFixtures';

const expected = "删除后日历结果中没有本轮 ID。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withCalendar(async (calendar, title, markDeleted) => {
      await calendar.delete();
      assertResult(!(await API.getCalendars()).some((value) => value.id === calendar.id), '日历删除后仍能查到。');
      markDeleted();
      return '已删除本轮创建的日历。';
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"授权日历访问。此用例仅写入本次创建的临时数据。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「删除临时日历」。程序执行 ExpoCalendar.delete 并读取结果。"}</Text>
        <Text>{"2. 在「执行结果」核对字段。临时日历及事件会在本次测试结束时删除。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"删除临时日历"}>
        <ActionButton
          label={"删除临时日历"}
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
