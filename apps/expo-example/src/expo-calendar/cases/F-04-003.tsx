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
      await attendee.update({ name: 'Expo updated' });
      assertResult((await event.getAttendees()).some((row) => row.id === attendee.id && row.name === 'Expo updated'), '参会人名称没有更新。');
      return '读回更新后的参会人名称。';
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"授权日历访问。此用例仅写入本次创建的临时数据。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「更新合成参会人」。程序执行 ExpoCalendarAttendee.update 并读取结果。"}</Text>
        <Text>{"2. 在「执行结果」核对字段。临时日历及事件会在本次测试结束时删除。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"更新合成参会人"}>
        <ActionButton
          label={"更新合成参会人"}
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
