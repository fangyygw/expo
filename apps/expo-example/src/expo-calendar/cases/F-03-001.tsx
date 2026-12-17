import { Text } from 'react-native';
import * as API from 'expo-calendar';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withCalendar } from '../calendarFixtures';

const expected = "临时日历有 ID，官方查询能回读名称。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withCalendar(async (calendar, title, markDeleted) => {
      const actual = await API.ExpoCalendar.get(calendar.id);
      assertResult(actual.id === calendar.id && actual.title === title, '新日历 ID 或标题不一致。');
      return '日历已创建并读回。';
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"授权日历访问。此用例仅写入本次创建的临时数据。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「创建临时日历」。程序执行 createCalendar 并读取结果。"}</Text>
        <Text>{"2. 在「执行结果」核对字段。临时日历及事件会在本次测试结束时删除。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"创建临时日历"}>
        <ActionButton
          label={"创建临时日历"}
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
