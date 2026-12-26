import { Platform, Text } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { isHarmony, sampleAttendee, withEvent } from '../calendarFixtures';

const expected =
  '仅使用保留域名样例邮箱写入参会人，返回非空 attendee.id 且 event.getAttendees() 能回读该记录，结束后自动清理。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'android' && !isHarmony) {
      throw new CaseConditionError(
        `该 API（ExpoCalendarEvent.createAttendee）仅在 Android 与 HarmonyOS 上支持写入参会人，当前平台（${Platform.OS}）不适用。`
      );
    }
    return withEvent(async ({ event }) => {
      const attendee = await event.createAttendee(sampleAttendee);
      const rows = await event.getAttendees();
      const matched = rows.find((row) => row.id === attendee.id);
      assertResult(Boolean(attendee.id && matched), '参会人没有写入或回读缺失。');
      return `已写入并回读参会人：id=${attendee.id}，name=${matched!.name}，email=${matched!.email}，role=${matched!.role}`;
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>
          已授予日历读写权限。本用例仅使用保留域名样例邮箱（sample@example.invalid），写入临时日程并在结束时自动清理。
        </Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>
          {
            '1. 点击「添加合成参会人」。程序调用 event.createAttendee 后再调用 event.getAttendees() 回读。\n2. 在「执行结果」核对 id、name、email 与 role。'
          }
        </Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="添加合成参会人">
        <ActionButton
          label="添加合成参会人"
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
