import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { requireIosCalendar, withEvent } from '../calendarFixtures';

const expected =
  'iOS 上可同步取到重复日程的首个实例且起始日期相同；HarmonyOS / Android 上因该接口为 iOS 平台特有，应显示「条件不满足」。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    await requireIosCalendar(
      'ExpoCalendarEvent.getOccurrenceSync',
      'listEvents() 按时间范围查询重复日程'
    );
    return withEvent(async ({ event, start }) => {
      const occurrence = event.getOccurrenceSync({ instanceStartDate: start });
      assertResult(
        new Date(occurrence.startDate).getTime() === start.getTime(),
        '重复事件实例的时间不同。'
      );
      return '实例开始时间：' + new Date(occurrence.startDate).toISOString();
    }, true);
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>
          仅 iOS 支持基于 RecurringEventOptions 同步获取重复日程实例（getOccurrenceSync）；Android / HarmonyOS 不适用。
        </Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>
          {
            '1. 点击「读取重复事件实例」。\n2. 在 Android / HarmonyOS 上确认「执行结果」显示「条件不满足」及替代建议，无崩溃。'
          }
        </Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="读取重复事件实例">
        <ActionButton
          label="读取重复事件实例"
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
