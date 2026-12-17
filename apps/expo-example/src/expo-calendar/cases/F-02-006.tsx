import { Text } from 'react-native';
import * as API from 'expo-calendar';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { requireCalendar } from '../calendarFixtures';

const expected = "返回可读的日历或账户结果，记录 ID 字段非空。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    await requireCalendar();
    const value = await API.getCalendars(API.EntityTypes.EVENT);
    assertResult(Array.isArray(value) && value.every((item) => item.id), '返回无效日历 ID。');
    return '事件日历数量：' + value.length;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"授权日历访问。此用例仅写入本次创建的临时数据。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「读取事件日历列表」。程序执行 getCalendars 并读取结果。"}</Text>
        <Text>{"2. 在「执行结果」核对字段。临时日历及事件会在本次测试结束时删除。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"读取事件日历列表"}>
        <ActionButton
          label={"读取事件日历列表"}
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
