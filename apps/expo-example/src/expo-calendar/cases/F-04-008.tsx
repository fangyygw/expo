import * as API from 'expo-calendar';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withReminder } from '../calendarFixtures';

const expected =
  'iOS 上更新测试提醒标题并回读新值；HarmonyOS / Android 上因提醒事项为 iOS 平台特有，应显示「条件不满足」。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withReminder(async ({ reminder, title }) => {
      await reminder.update({ title: title + '-new' });
      assertResult(Boolean(reminder.id), '测试提醒没有 ID。');
      const reread = await API.ExpoCalendarReminder.get(reminder.id!);
      assertResult(reread.title === title + '-new', '提醒标题未更新。');
      return `提醒标题更新回读通过：${title} -> ${reread.title}`;
    }, 'ExpoCalendarReminder.update');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>仅 iOS 平台支持提醒事项（Reminders）；HarmonyOS 与 Android 不适用本接口。</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>
          {
            '1. 点击「更新测试提醒标题」。\n2. 在 Android / HarmonyOS 上确认「执行结果」显示「条件不满足」及清晰原因说明，无崩溃。'
          }
        </Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="更新测试提醒标题">
        <ActionButton
          label="更新测试提醒标题"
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
