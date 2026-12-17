import { Text } from 'react-native';
import * as API from 'expo-calendar';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withEvent, requireIosCalendar } from '../calendarFixtures';

const expected = "iOS 的重复日程可取到首个实例，起始日期相同。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    await requireIosCalendar();
    return withEvent(async ({ calendar, event, start, title, from, to }) => {
      const occurrence = event.getOccurrenceSync({ instanceStartDate: start });
      assertResult(new Date(occurrence.startDate).getTime() === start.getTime(), '重复事件实例的时间不同。');
      return '实例开始时间：' + occurrence.startDate;
    }, true);
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"授权日历访问。此用例仅写入本次创建的临时数据。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「读取重复事件实例」。程序执行 ExpoCalendarEvent.getOccurrenceSync 并读取结果。"}</Text>
        <Text>{"2. 在「执行结果」核对字段。临时日历及事件会在本次测试结束时删除。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"读取重复事件实例"}>
        <ActionButton
          label={"读取重复事件实例"}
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
