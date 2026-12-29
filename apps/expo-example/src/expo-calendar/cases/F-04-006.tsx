import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withReminder } from '../calendarFixtures';

const expected =
  'iOS 上按范围查询返回新建的测试提醒；HarmonyOS / Android 上因提醒事项为 iOS 平台特有，应显示「条件不满足」。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withReminder(async ({ calendar, reminder }) => {
      const list = await calendar.listReminders(null, null);
      assertResult(
        list.some((item) => item.id === reminder.id),
        '查询范围缺少本次提醒。'
      );
      return `查询返回 ${list.length} 条提醒，命中 id=${reminder.id}`;
    }, 'ExpoCalendar.listReminders');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>仅 iOS 平台支持提醒事项（Reminders）；HarmonyOS 与 Android 不适用本接口。</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>
          {
            '1. 点击「按范围列出提醒」。\n2. 在 Android / HarmonyOS 上确认「执行结果」显示「条件不满足」及清晰原因说明，无崩溃。'
          }
        </Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="按范围列出提醒">
        <ActionButton
          label="按范围列出提醒"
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
