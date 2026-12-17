import { Text } from 'react-native';
import * as API from 'expo-calendar';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withCalendar } from '../calendarFixtures';

const expected = "按 ID 读回的日历记录与新建样例一致。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withCalendar(async (calendar, title, markDeleted) => {
      const actual = await API.ExpoCalendar.get(calendar.id);
      assertResult(actual.title === title, 'ID 对应的日历标题错误。');
      return '临时日历标题匹配。';
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"授权日历访问。此用例仅写入本次创建的临时数据。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「按 ID 读取日历」。程序执行 ExpoCalendar.get 并读取结果。"}</Text>
        <Text>{"2. 在「执行结果」核对字段。临时日历及事件会在本次测试结束时删除。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"按 ID 读取日历"}>
        <ActionButton
          label={"按 ID 读取日历"}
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
