import { Platform, Text } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { isHarmony, sampleAttendee, withEvent } from '../calendarFixtures';

const expected = 'event.getAttendees() 返回包含保留域名样例邮箱的参会人数组，结束后自动清理。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'android' && !isHarmony) {
      throw new CaseConditionError(
        `该测试依赖写入合成参会人（仅 Android 与 HarmonyOS 支持），当前平台（${Platform.OS}）不适用。`
      );
    }
    return withEvent(async ({ event }) => {
      await event.createAttendee(sampleAttendee);
      const rows = await event.getAttendees();
      const matched = rows.find((row) => row.email === sampleAttendee.email);
      assertResult(Boolean(matched), '未读到保留域名的样例参会人。');
      return `回读参会人总数 = ${rows.length}；命中 email=${matched!.email}，name=${matched!.name}，role=${matched!.role}`;
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>
          已授予日历读写权限。本用例在临时日程添加保留域名样例参会人后查询回读，结束时自动删除临时记录。
        </Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>
          {
            '1. 点击「读取合成参会人」。程序调用 event.getAttendees() 并核对邮箱字段。\n2. 在「执行结果」查看返回的参会人数量与字段。'
          }
        </Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="读取合成参会人">
        <ActionButton
          label="读取合成参会人"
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
