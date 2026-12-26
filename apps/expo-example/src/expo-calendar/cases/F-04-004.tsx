import { Platform, Text } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { isHarmony, sampleAttendee, withEvent } from '../calendarFixtures';

const expected = '调用 attendee.delete() 后，event.getAttendees() 不再返回该参会人 ID。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'android' && !isHarmony) {
      throw new CaseConditionError(
        `该 API（ExpoCalendarAttendee.delete）仅在 Android 与 HarmonyOS 上支持，当前平台（${Platform.OS}）不适用。`
      );
    }
    return withEvent(async ({ event }) => {
      const attendee = await event.createAttendee(sampleAttendee);
      const removedId = attendee.id;
      await attendee.delete();
      const rows = await event.getAttendees();
      assertResult(
        !rows.some((row) => row.id === removedId),
        `删除后仍存在参会人 id=${removedId}`
      );
      return `已移除合成参会人 id=${removedId}，当前剩余参会人数 = ${rows.length}`;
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
            '1. 点击「移除合成参会人」。程序创建合成参会人后执行 attendee.delete() 并重新查询参会人列表。\n2. 在「执行结果」确认目标 ID 已移除且剩余数为 0。'
          }
        </Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="移除合成参会人">
        <ActionButton
          label="移除合成参会人"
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
