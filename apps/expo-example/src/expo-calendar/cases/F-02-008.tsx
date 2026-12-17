import { Text } from 'react-native';
import * as API from 'expo-calendar';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { requireIosCalendar } from '../calendarFixtures';

const expected = "返回可读的日历或账户结果，记录 ID 字段非空。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    await requireIosCalendar();
    const rows = API.getSourcesSync();
    assertResult(rows.every((item) => item.id), '账户列表包含无效 ID。');
    return '账户数量：' + rows.length;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"授权日历访问。此用例仅写入本次创建的临时数据。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「读取 iOS 日历账户」。程序执行 getSourcesSync 并读取结果。"}</Text>
        <Text>{"2. 在「执行结果」核对字段。临时日历及事件会在本次测试结束时删除。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"读取 iOS 日历账户"}>
        <ActionButton
          label={"读取 iOS 日历账户"}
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
