import * as API from 'expo-calendar';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { requireIosCalendar } from '../calendarFixtures';

const expected =
  'iOS 上同步返回日历账户源列表且每项 ID 非空；HarmonyOS / Android 上因该 API 为 iOS 平台特有，应显示「条件不满足」。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    await requireIosCalendar('getSourcesSync', 'getCalendars() 并读取每个日历的 source 字段');
    const rows = API.getSourcesSync();
    assertResult(rows.every((item) => Boolean(item.id)), '账户列表包含无效 ID。');
    return '账户源数量 = ' + rows.length;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>仅 iOS 平台提供独立日历账户源接口 getSourcesSync；HarmonyOS 与 Android 不适用。</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>
          {
            '1. 点击「读取 iOS 日历账户」。\n2. 在 Android / HarmonyOS 上确认「执行结果」显示「条件不满足」及推荐替代 API 说明，无崩溃。'
          }
        </Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="读取 iOS 日历账户">
        <ActionButton
          label="读取 iOS 日历账户"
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
