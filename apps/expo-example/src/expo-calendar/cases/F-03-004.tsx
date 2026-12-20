import * as API from 'expo-calendar';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withCalendar } from '../calendarFixtures';

const expected = '调用 calendar.delete() 后，getCalendars() 中不再包含本轮临时日历 ID。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withCalendar(async (calendar, _title, markDeleted) => {
      const targetId = calendar.id;
      await calendar.delete();
      markDeleted();
      const remaining = await API.getCalendars();
      assertResult(
        !remaining.some((value) => value.id === targetId),
        `日历删除后仍能查到 id=${targetId}`
      );
      return `已删除临时日历 id=${targetId}，当前剩余日历数 = ${remaining.length}`;
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>已授予日历读写权限。此用例仅创建并删除本次临时日历，不影响系统已有日历。</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>
          {
            '1. 点击「删除临时日历」。程序新建临时日历后执行 calendar.delete() 并重新查询日历列表。\n2. 在「执行结果」核对已删除 ID 与剩余日历数。'
          }
        </Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="删除临时日历">
        <ActionButton
          label="删除临时日历"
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
