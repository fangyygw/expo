import * as API from 'expo-calendar';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { requireIosCalendar } from '../calendarFixtures';

const expected =
  'iOS 上同步返回默认日历对象且 ID 非空；HarmonyOS / Android 上因该 API 为 iOS 平台特有，应显示「条件不满足」。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    await requireIosCalendar('getDefaultCalendarSync', 'getCalendars() 获取可用日历');
    const value = API.getDefaultCalendarSync();
    assertResult(Boolean(value && value.id), '默认日历 ID 为空。');
    return `默认日历 id=${value.id}，title=${value.title}`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>
          仅 iOS 平台提供同步默认日历接口 getDefaultCalendarSync；HarmonyOS 与 Android 不适用。
        </Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>
          {
            '1. 点击「读取默认日历」。\n2. 在 Android / HarmonyOS 上确认「执行结果」显示「条件不满足」及推荐替代 API 说明，无崩溃。'
          }
        </Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="读取默认日历">
        <ActionButton
          label="读取默认日历"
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
