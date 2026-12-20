import * as API from 'expo-calendar';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withCalendar } from '../calendarFixtures';

const expected = '临时日历创建后具备有效 ID，ExpoCalendar.get 能回读相同标题，且测试结束自动清理。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withCalendar(async (calendar, title) => {
      const actual = await API.ExpoCalendar.get(calendar.id);
      assertResult(
        actual.id === calendar.id && actual.title === title,
        `新日历 ID 或标题不一致：期望 ${calendar.id}/${title}，实际 ${actual.id}/${actual.title}`
      );
      return `已创建并回读 id=${actual.id}，title=${actual.title}，source.type=${actual.source?.type ?? '-'}（测试结束已删除）`;
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>已授予日历读写权限。此用例仅创建一条临时本地日历并在结束时自动删除。</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>
          {
            '1. 点击「创建临时日历」。程序调用 createCalendar 并使用 ExpoCalendar.get 回读校验。\n2. 在「执行结果」核对 id、title 及自动清理结果。'
          }
        </Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="创建临时日历">
        <ActionButton
          label="创建临时日历"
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
