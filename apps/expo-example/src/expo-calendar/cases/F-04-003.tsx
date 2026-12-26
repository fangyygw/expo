import * as API from 'expo-calendar';
import { Platform, Text } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { isHarmony, sampleAttendee, withEvent } from '../calendarFixtures';

const expected =
  '调用 attendee.update() 修改姓名与状态后，event.getAttendees() 回读新姓名与 accepted 状态，结束后自动清理。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'android' && !isHarmony) {
      throw new CaseConditionError(
        `该 API（ExpoCalendarAttendee.update）仅在 Android 与 HarmonyOS 上支持，当前平台（${Platform.OS}）不适用。`
      );
    }
    return withEvent(async ({ event }) => {
      const attendee = await event.createAttendee(sampleAttendee);
      await attendee.update({ name: 'Expo updated', status: API.AttendeeStatus.ACCEPTED });
      const rows = await event.getAttendees();
      const matched = rows.find((row) => row.id === attendee.id);
      assertResult(
        Boolean(
          matched && matched.name === 'Expo updated' && matched.status === API.AttendeeStatus.ACCEPTED
        ),
        `参会人更新未生效：实际 ${JSON.stringify(matched)}`
      );
      return `更新并回读通过：name ${sampleAttendee.name} -> ${matched!.name}，status=${matched!.status}`;
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>已授予日历读写权限。仅使用保留域名样例邮箱，测试结束自动清理临时日程与日历。</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>
          {
            '1. 点击「更新合成参会人」。程序创建合成参会人后调用 attendee.update 更新姓名和接受状态，并重新读取核对。\n2. 在「执行结果」核对更新前后的 name 与 status。'
          }
        </Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="更新合成参会人">
        <ActionButton
          label="更新合成参会人"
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
