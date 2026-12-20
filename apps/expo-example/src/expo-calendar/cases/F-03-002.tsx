import * as API from 'expo-calendar';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withCalendar } from '../calendarFixtures';

const expected = 'ExpoCalendar.get(id) 按 ID 读回的日历记录与新建样例一致，结束后自动清理。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withCalendar(async (calendar, title) => {
      const actual = await API.ExpoCalendar.get(calendar.id);
      assertResult(
        actual.id === calendar.id && actual.title === title,
        `ID 对应的日历标题错误：期望 ${title}，实际 ${actual.title}`
      );
      return `按 ID 回读一致：id=${actual.id}，title=${actual.title}，allowsModifications=${actual.allowsModifications}`;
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
            '1. 点击「按 ID 读取日历」。程序新建临时日历后执行 ExpoCalendar.get 并校验字段。\n2. 在「执行结果」核对回读的 id 与 title。'
          }
        </Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="按 ID 读取日历">
        <ActionButton
          label="按 ID 读取日历"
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
