import { Platform, Text } from 'react-native';
import * as API from 'expo-calendar';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withEvent, sampleAttendee } from '../calendarFixtures';

const expected = "仅使用保留域名样例邮箱，记录变更可通过对应日程验证。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'android' && String(Platform.OS) !== 'harmony') throw new CaseConditionError('此参会人写入场景使用 Android 与鸿蒙接口。');
    return withEvent(async ({ event }) => {
      const attendee = await event.createAttendee(sampleAttendee);
      await attendee.delete();
      assertResult(!(await event.getAttendees()).some((row) => row.id === attendee.id), '删除后仍存在参会人。');
      return '合成参会人已移除。';
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"授权日历访问。此用例仅写入本次创建的临时数据。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「移除合成参会人」。程序执行 ExpoCalendarAttendee.delete 并读取结果。"}</Text>
        <Text>{"2. 在「执行结果」核对字段。临时日历及事件会在本次测试结束时删除。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"移除合成参会人"}>
        <ActionButton
          label={"移除合成参会人"}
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
